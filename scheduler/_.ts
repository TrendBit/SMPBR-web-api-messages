import { isNumber, isObject } from "../../../lib/web-components/other/utils";
import { ApiUnparsableBody, type apiTarget, checkArray, checkBoolean, checkNull, checkNumber, checkString, checkStringEnum, checkTimestamp, sendJsonApiMessage, sendTextApiMessage, type apiMessageOptions } from "../apiMessageBase"
import { reactorApiTarget } from "../apiMessageConfig";

export namespace Scheduler {
    export type getScheduledResult = {
        fileName: string,
        content: string
    }

    export async function sendGetScheduled(target : apiTarget = reactorApiTarget) : Promise<getScheduledResult>{
        let opts : apiMessageOptions = {
            url: "/scheduler/recipe",
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkString(data,"name",opts);
        checkString(data,"content",opts);

        return {
            fileName: data.name,
            content: data.content
        }
    }

    export type setSchedule = {
        fileName : string
    }

    export async function sendSetScheduled(options : setSchedule, target : apiTarget = reactorApiTarget) : Promise<void> {
        let opts : apiMessageOptions = {
            url: "/scheduler/recipe/"+encodeURI(options.fileName),
            method: "POST",
            target: target
        }

        await sendTextApiMessage(opts);
    }

    export type startScheduledResult = {
        processId : number
    }

    export async function sendStartScheduled(target : apiTarget = reactorApiTarget) : Promise<startScheduledResult>{
        let opts : apiMessageOptions = {
            url: "/scheduler/start",
            method: "POST",
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkNumber(data,"processId",opts);

        return {
            processId: data.processId
        }
    }

    export async function sendStopScheduled(target : apiTarget = reactorApiTarget) : Promise<void>{
        let opts : apiMessageOptions = {
            url: "/scheduler/stop",
            method: "POST",
            target: target
        }

        await sendTextApiMessage(opts);
    }

    export const SchedulerStates = [ "NoScript", "Ready", "Queued", "Running", "Stopping", "Finished", "Stopped", "Failed"] as const;
    export type SchedulerState = typeof SchedulerStates[number];

    const schedulerStatuses : readonly SchedulerState[] = [
        "NoScript", "Ready", "Queued", "Running", "Stopping", "Finished", "Stopped", "Failed"
    ]

    export type statusResult = {
        recipeName: string,
        status: SchedulerState
    }

    export async function sendSchedulerStatus(target : apiTarget = reactorApiTarget) : Promise<statusResult>{
        let opts : apiMessageOptions = {
            url: "/scheduler/status",
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkString(data,"name",opts);
        checkStringEnum(data,"status",schedulerStatuses,opts);

        return {
            recipeName: data.name,
            status: data.status as SchedulerState
        }
    }

    export type runtimeInfoResult = {
        processId: number,
        name: string,
        finalMessage: string,
        stack: number[],
        output: { timeStamp: string, output: string }[],
        state: SchedulerState,
        startedAt: Date | undefined,
        variables: Record<string, number>
    }

    export async function sendRuntimeInfo(target : apiTarget = reactorApiTarget) : Promise<runtimeInfoResult>{
        let opts : apiMessageOptions = {
            url: "/scheduler/runtime",
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;
        let output : { timeStamp: string, output: string }[] = [];

        checkNumber(data,"processId",opts);
        checkString(data,"name",opts);
        checkString(data,"finalMessage",opts);
        checkArray(data,"stack",(el)=>{
            checkNumber({data:el},"data",opts);
            return true;
        },opts);
        checkArray(data,"output",(el)=>{
            checkString({data:el},"data",opts);

            let split = (el as string).split(" ");
            if(split.length > 2){
                output.push({
                    timeStamp: split.slice(0,2).join(" "),
                    output: split.slice(2).join(" ")
                })
            }else{
                return false
            }
            return true;
        },opts);

        let variables : Record<string, number> = {};
        if (data["variables"] !== undefined) {
            if (!isObject(data.variables)) {
                throw new ApiUnparsableBody(opts,"response should contain an object: variables");
            }
            for (let key of Object.keys(data.variables)) {
                if (!isNumber(data.variables[key])) {
                    throw new ApiUnparsableBody(opts,`response should contain a number: variables.${key}`);
                }
                variables[key] = data.variables[key];
            }
        }
        
        let startedAtGiven = true;
        if (data["startedAt"] !== undefined) {
            try {
                checkTimestamp(data,"startedAt",opts);
            } catch (error) {
                startedAtGiven=false;
                checkNull(data,"startedAt",opts);
            }
        } else {
            startedAtGiven = false;
        }

        let state: SchedulerState = "Failed"
        
        try {
            checkStringEnum(data, "status", SchedulerStates, opts);
            state = data.status
        } catch (e) {
            checkBoolean(data,"started",opts);
            checkBoolean(data, "stopped", opts);

            console.debug("falling back to old runtime info format")
            
            if(data.started && !data.stopped){
                state = "Running"
            }
            if(!data.started && data.stopped){
                state = "Stopped"
            }
            if(data.started && data.stopped){
                state = "Finished"
            }
        }
        
        

        return {
            processId: data.processId,
            name: data.name,
            finalMessage: data.finalMessage,
            stack: data.stack,
            output: output,
            state: state,
            startedAt: startedAtGiven?(new Date(data.startedAt)):(undefined),
            variables: variables
        }
    }
}
