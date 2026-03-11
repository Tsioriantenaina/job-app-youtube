"use client";

import { Board, Column, JobApplication } from "@/lib/models/models.types";
import {
    Award,
    Calendar,
    CheckCircle2,
    Mic,
    MoreHorizontal,
    MoreVertical,
    Trash2,
    XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import CreateJobDialog from "./create-job-dialog";
import JobApplicationCard from "./job-application-card";
import { useBoard } from "@/lib/hooks/useBoards";

interface KanbanBoardProps {
    board: Board; // Replace with your actual board type
    userId: string;
}

interface ColConfig {
    color: string;
    icon: React.ReactNode;
}

const COLUMN_CONFIG: Array<ColConfig> = [
    { color: "bg-blue-500", icon: <Calendar className="h-4 w-4" /> }, // Applied
    { color: "bg-purple-500", icon: <CheckCircle2 className="h-4 w-4" /> }, // Interviewing
    { color: "bg-green-500", icon: <Mic className="h-4 w-4" /> }, // Offer
    { color: "bg-yellow-500", icon: <Award className="h-4 w-4" /> }, // Rejected
    { color: "bg-red-500", icon: <XCircle className="h-4 w-4" /> }, // Rejected
];

const DroppableColumn = ({
    column,
    config,
    boardId,
    sortedColumns,
}: {
    column: Column;
    config: ColConfig;
    boardId: string;
    sortedColumns: Column[];
}) => {
    const sortedJobs =
        column.jobApplications?.sort((a, b) => a.order - b.order) || [];

    return (
        <Card className="min-w-[300px] flex-shrink-0 shadow-md p-0">
            <CardHeader
                className={`${config.color} text-white rounded-t-lg pb-3 pt-3`}
            >
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <div>{config.icon}</div>
                        <CardTitle className="text-white text-base font-semibold">
                            {column.name}
                        </CardTitle>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <MoreVertical className="cursor-pointer h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            align="end"
                            className="min-w-[150px]"
                        >
                            <DropdownMenuItem className="text-destructive cursor-pointer">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Column
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </CardHeader>
            <CardContent
                className={`space-y-2 pt-4 bg-gray-50/50 min-h-[400px] rounded-b-lg`}
            >
                {sortedJobs.map((job) => (
                    <SortableJobCard
                        key={job._id}
                        job={{ ...job, columnId: job.columnId || column._id }}
                        columns={sortedColumns}
                    />
                ))}
                <CreateJobDialog columnId={column._id} boardId={boardId} />
            </CardContent>
        </Card>
    );
};

const SortableJobCard = ({
    job,
    columns,
}: {
    job: JobApplication;
    columns: Column[];
}) => {
    return <JobApplicationCard job={job} columns={columns} />;
};

const KanbanBoard = ({ board, userId }: KanbanBoardProps) => {
    const { columns, moveJob } = useBoard(board);

    const sortedColumns = columns?.sort((a, b) => a.order - b.order) || [];
    return (
        <div>
            <div>
                {columns.map((column, index) => {
                    const config = COLUMN_CONFIG[index] || {
                        color: "bg-gray-500",
                        icon: <Calendar className="h-4 w-4" />,
                    };

                    return (
                        <DroppableColumn
                            key={index}
                            column={column}
                            config={config}
                            boardId={board._id}
                            sortedColumns={sortedColumns}
                        />
                    );
                })}
            </div>
        </div>
    );
};

export default KanbanBoard;
