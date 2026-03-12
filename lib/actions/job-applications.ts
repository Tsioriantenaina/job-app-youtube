"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "../auth/auth";
import connectDB from "../db";
import { Board, Column, JobApplication } from "../models";

interface JobApplicationData {
    company: string;
    position: string;
    location?: string;
    notes?: string;
    salary?: string;
    jobUrl?: string;
    columnId: string;
    boardId: string;
    tags?: string[];
    description?: string;
}

export async function createJobApplication(data: JobApplicationData) {
    const session = await getSession();
    if (!session?.user) {
        return { error: "Unauthorized" };
    }

    await connectDB();

    const {
        company,
        position,
        location,
        notes,
        salary,
        jobUrl,
        columnId,
        boardId,
        tags,
        description,
    } = data;

    if (!company || !position || !columnId || !boardId) {
        return { error: "Missing required fields" };
    }

    //Verify board ownership
    const board = await Board.findOne({
        _id: boardId,
        userId: session.user.id,
    });
    if (!board) {
        return { error: "Board not found or unauthorized" };
    }

    //Verify column belongs to board
    const column = await Column.findOne({ _id: columnId, boardId: boardId });
    if (!column) {
        return { error: "Column not found in specified board" };
    }

    // Determine order for new job application
    const maxOrder = (await JobApplication.findOne({ columnId })
        .sort({ order: -1 })
        .select("order")
        .lean()) as { order: number } | null;
    const newOrder = maxOrder ? maxOrder.order + 1 : 0;

    const jobApplication = await JobApplication.create({
        company,
        position,
        location,
        notes,
        salary,
        jobUrl,
        columnId,
        boardId,
        tags: tags || [],
        description,
        status: "applied",
        order: newOrder,
        userId: session.user.id,
    });

    await Column.findByIdAndUpdate(columnId, {
        $push: { jobApplications: jobApplication._id },
    });

    revalidatePath("/dashboard");

    return { data: JSON.parse(JSON.stringify(jobApplication)) };
}

/**
 * updateJopApplication()
 *
 * @param id - Job ID
 * @param updates - updated JOB
 * @returns
 */
export async function updateJobApplication(
    id: string,
    updates: {
        company?: string;
        position?: string;
        location?: string;
        notes?: string;
        salary?: string;
        jobUrl?: string;
        columnId?: string;
        order?: number;
        tags?: string[];
        description?: string;
    },
) {
    const jobApplication = await jobApplicationAuthorizedValidation(id);

    const { columnId, order, ...otherUpdates } = updates;

    const updatesToApply: Partial<{
        company: string;
        position: string;
        location: string;
        notes: string;
        salary: string;
        jobUrl: string;
        columnId: string;
        order: number;
        tags: string[];
        description: string;
    }> = otherUpdates;

    const currentColumnId = jobApplication.columnId.toString();
    const newColumnId = columnId?.toString();

    const isMovingToDifferentColumn =
        newColumnId && newColumnId !== currentColumnId;
    if (isMovingToDifferentColumn) {
        // Remove from old column
        await Column.findByIdAndUpdate(currentColumnId, {
            $pull: { jobApplications: id },
        });

        // Get jobs in target column to determine new order
        const jobsInTargetColumn = await JobApplication.find({
            columnId: newColumnId,
            _id: { $ne: id },
        })
            .sort({ order: 1 })
            .lean();

        let newOrderValue: number;
        if (order !== undefined && order !== 0) {
            newOrderValue = order * 100;
            // Shift existing jobs in target column to make space for moved job
            const jobsThatNeedToShift = jobsInTargetColumn.slice(order);
            for (const job of jobsThatNeedToShift) {
                await JobApplication.findByIdAndUpdate(job._id, {
                    $set: { order: job.order + 100 },
                });
            }

            /*
        Version plus performante (pro)
        Avantage :
            🚀 1 seule requête MongoDB
            ⚡ beaucoup plus rapide
      */
            // await JobApplication.bulkWrite(
            //     jobsThatNeedToShift.map((job) => ({
            //         updateOne: {
            //             filter: { _id: job._id },
            //             update: { $set: { order: job.order + 100 } },
            //         },
            //     })),
            // );
        } else {
            if (jobsInTargetColumn.length > 0) {
                // Place moved job at the end of the target column
                const lastJobOrder =
                    jobsInTargetColumn[jobsInTargetColumn.length - 1].order;
                newOrderValue = lastJobOrder + 100;
            } else {
                // Target column is empty, place moved job at the start
                newOrderValue = 0;
            }
        }

        // Update job application with new column and order
        updatesToApply.columnId = newColumnId;
        updatesToApply.order = newOrderValue;

        // Add to new column
        await Column.findByIdAndUpdate(newColumnId, {
            $push: { jobApplications: id },
        });
    } else if (order !== undefined && order !== null) {
        const otherJobsInColumn = await JobApplication.find({
            columnId: currentColumnId,
            _id: { $ne: id },
        })
            .sort({ order: 1 })
            .lean();

        const currentJobOrder = jobApplication.order || 0;
        const currentPositionIndex = otherJobsInColumn.findIndex(
            (job) => job.order > currentJobOrder,
        );

        // currentPositionIndex === -1 signifie que le job est actuellement à la fin de la liste (currentPositionIndex === otherJobsInColumn.length - 1)
        // Si on veut le déplacer à une position plus élevée (order plus petit), on doit trouver l'index de la position cible
        // Si on veut le déplacer à une position plus basse (order plus grand), on doit trouver l'index de la position cible en tenant compte du fait que le job sera retiré de sa position actuelle
        const oldPositionIndex =
            currentPositionIndex === -1
                ? otherJobsInColumn.length
                : currentPositionIndex;

        const newOrderValue = order * 100;

        if (order < oldPositionIndex) {
            // Déplacement vers une position plus élevée
            const jobsToShiftDown = otherJobsInColumn.slice(
                order,
                oldPositionIndex,
            );
            for (const job of jobsToShiftDown) {
                await JobApplication.findByIdAndUpdate(job._id, {
                    $set: { order: job.order + 100 },
                });
            }

            // await JobApplication.bulkWrite(
            //     jobsToShiftDown.map((job) => ({
            //         updateOne: {
            //             filter: { _id: job._id },
            //             update: { $set: { order: job.order + 100 } },
            //         },
            //     })),
            // );
        } else if (order > oldPositionIndex) {
            // Déplacer vers une position plus bas
            const jobsToShiftUp = otherJobsInColumn.slice(
                oldPositionIndex,
                order,
            );
            await JobApplication.bulkWrite(
                jobsToShiftUp.map((job) => ({
                    updateOne: {
                        filter: { _id: job._id },
                        update: {
                            $set: { order: Math.max(0, job.order - 100) },
                        },
                    },
                })),
            );
        }

        updatesToApply.order = newOrderValue;
    }

    const updated = await JobApplication.findByIdAndUpdate(id, updatesToApply, {
        new: true,
    });

    revalidatePath("/dashboard");

    return { data: JSON.parse(JSON.stringify(updated)) };
}

/**
 * deleteJobApplication()  Deletele the jobe application and remove the ID in the column also
 *
 * @param id - ID of the job
 * @returns
 */
export async function deleteJobApplication(
    id: string,
): Promise<{ success: true } | { error: string }> {
    const jobApplication = await jobApplicationAuthorizedValidation(id);

    await Column.findByIdAndUpdate(jobApplication.columnId, {
        $pull: { jobApplications: id },
    });

    await JobApplication.deleteOne({ _id: id });

    revalidatePath("/dashboard");

    return { success: true };
}

const jobApplicationAuthorizedValidation = async (id: string) => {
    const session = await getSession();
    if (!session?.user) {
        return { error: "Unauthorized" };
    }

    const jobApplication = await JobApplication.findById(id);
    if (!jobApplication) {
        return { error: "Job application not found" };
    }

    if (jobApplication.userId !== session.user.id) {
        return { error: "Unauthorized" };
    }

    return jobApplication;
};
