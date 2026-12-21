import { type apiTarget, checkNumber, sendJsonApiMessage, type apiMessageOptions } from "../apiMessageBase"
import { reactorApiTarget } from "../apiMessageConfig";

export namespace Control_Mixer{
    export type infoResult = {
        maxRPM: number
        minRPM: number,
    }

    export async function sendInfo(target : apiTarget = reactorApiTarget) : Promise<infoResult>{
        let opts : apiMessageOptions= {
            url: "/control/mixer/info",
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkNumber(data,"max_rpm",opts);
        checkNumber(data,"min_rpm",opts);

        return {
            maxRPM : data.max_rpm,
            minRPM : data.min_rpm
        };
    }

    export type stirOptions = {
        rpm: number,
        time: number
    }

    export async function sendStir(options : stirOptions, target : apiTarget = reactorApiTarget) : Promise<void>{
        let opts : apiMessageOptions = {
            url: "/control/mixer/stir",
            method: "POST",
            data: JSON.stringify({
                rpm: options.rpm,
                time: options.time
            }),
            target: target
        }

        await sendJsonApiMessage(opts);
    }
}
