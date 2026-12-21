import { type apiTarget, checkArray, checkBoolean, checkNull, checkNumber, checkString, checkStringEnum, checkTimestamp, sendJsonApiMessage, type apiMessageOptions, type onUploadProgressType } from "../apiMessageBase"
import { reactorApiTarget, smbr_apiMessageConfig } from "../apiMessageConfig"

export namespace Services{
    export const serviceTypes = ["core-module","api-server","web-control-ts","database-export","startup-updates","can0","avahi-daemon","swupdate","telegraf"] as const
    export type serviceType = typeof serviceTypes[number]

    export type stateTypes =  "ok" | "problem" | "critical-problem"

    export type serviceStatus = {
        name : string,
        loadState : string,
        activeState : string,
        subState : string,
        enabled : boolean,
        mainPid : number,
        since : Date | undefined,
        stateType: stateTypes
    }

    export type servicesStatusResult = {
        services: serviceStatus[]
    }

    function parseServiceStatus(el : any, opts : apiMessageOptions) : serviceStatus{
        checkString(el,"name",opts);
        checkString(el,"load_state",opts);
        checkString(el,"active_state",opts);
        checkString(el,"sub_state",opts);
        checkBoolean(el,"enabled",opts);
        checkNumber(el,"main_pid",opts);
        checkTimestamp(el, "since", opts);

        let stateType : stateTypes
        switch(el.active_state){
            case "active":
                stateType = "ok"
                break
            case "not installed":
            case "failed":
            case "inactive":
                stateType = "critical-problem"
                break
            default:
                stateType = "problem"
        }

        return {
            name: el.name,
            loadState: el.load_state,
            activeState: el.active_state,
            subState: el.sub_state,
            enabled: el.enabled,
            mainPid: el.main_pid,
            since: new Date(el.since),
            stateType: stateType
        }
    }

    export async function sendServicesStatus(target : apiTarget = reactorApiTarget) : Promise<servicesStatusResult>{
        let opts : apiMessageOptions = {
            url: "/services",
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = { services: result.jsonValue };

        let parsedData : serviceStatus[] = [];

        checkArray(data,"services",(el)=>{
            checkString(el,"name",opts);
            checkString(el,"load_state",opts);
            checkString(el,"active_state",opts);
            checkString(el,"sub_state",opts);
            checkBoolean(el,"enabled",opts);
            checkNumber(el, "main_pid", opts);
            let hasTimestamp;
            try {
                checkTimestamp(el, "since", opts);
                hasTimestamp=true
            } catch (e) {
                hasTimestamp=false
            }

            let stateType : stateTypes
            switch(el.active_state){
                case "active":
                    stateType = "ok"
                    break
                case "not installed":
                case "failed":
                case "inactive":
                    stateType = "critical-problem"
                    break
                default:
                    stateType = "problem"
            }

            parsedData.push({
                name: el.name,
                loadState: el.load_state,
                activeState: el.active_state,
                subState: el.sub_state,
                enabled: el.enabled,
                mainPid: el.main_pid,
                since: (hasTimestamp)?new Date(el.since):undefined,
                stateType: stateType
            })
            return true;
        },opts);

        return {services: parsedData};
    }

    export async function sendServiceStatus(service : serviceType, target : apiTarget = reactorApiTarget) : Promise<serviceStatus>{
        let opts : apiMessageOptions = {
            url: "/services/" + encodeURIComponent(service),
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        return parseServiceStatus(result.jsonValue,opts);
    }

    export type serviceLogsResult = {
        name : string,
        lines : string[]
    }

    export async function sendServiceLogs(service : serviceType, lines ?: number, target : apiTarget = reactorApiTarget) : Promise<serviceLogsResult>{
        if (lines !== undefined && (!Number.isInteger(lines) || lines < 1 || lines > 1000)) {
            throw Error("lines must be between 1 and 1000")
        }

        let url = "/services/" + encodeURIComponent(service) + "/logs";
        if (lines !== undefined) {
            url += "?lines=" + lines.toString();
        }

        let opts : apiMessageOptions = {
            url: url,
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkString(data,"name",opts);
        checkArray(data,"lines",(el)=>{
            checkString({data:el},"data",opts);
            return true;
        },opts);

        return {
            name: data.name,
            lines: data.lines
        };
    }

    export async function sendSwuUpdate(updateFile: File, target : apiTarget = reactorApiTarget, onProgress?: onUploadProgressType): Promise<void>{
        if (!updateFile.name.endsWith(".swu")) {
            throw Error("update file must be .swu")
        }

        let opts : apiMessageOptions = {
            url: "/services/swupdate/update",
            contentType: "application/octet-stream",
            method: "POST",
            validStatusCodes: [200, 202],
            data: await updateFile.arrayBuffer(),
            timeout: 600000,
            target: target,
            onUploadProgress: onProgress
        }

        let result = await sendJsonApiMessage(opts);

        smbr_apiMessageConfig.deviceRestartHandler({
            firmware: true
        })
    }

}
