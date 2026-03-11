import { NextRequest, NextResponse } from "next/server";
import { getSession } from "./lib/auth/auth";

export default async function proxy(request: NextRequest) {
    const session = await getSession();

    // const isDashboardRequest = request.nextUrl.pathname.startsWith("/dashboard");

    // if(isDashboardRequest && !session?.user) {
    //     return NextResponse.redirect(new URL("/sign-in", request.url));
    // }

    const isSignInRequest = request.nextUrl.pathname.startsWith("/sign-in");
    const isSignUpRequest = request.nextUrl.pathname.startsWith("/sign-up");

    if((isSignInRequest || isSignUpRequest) && session?.user) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
}