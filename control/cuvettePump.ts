import { type apiTarget, checkNumber, sendJsonApiMessage, type apiMessageOptions } from "../apiMessageBase"
import { reactorApiTarget } from "../apiMessageConfig";

export namespace Control_CuvettePump{
    export type infoResult = {
        maxFlowrate: number,
        minFlowrate: number
    }

    export async function sendInfo(target : apiTarget = reactorApiTarget) : Promise<infoResult>{
        let opts : apiMessageOptions = {
            url: "/control/cuvette_pump/info",
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkNumber(data,"max_flowrate",opts);
        checkNumber(data,"min_flowrate",opts);

        return {
            maxFlowrate: data.max_flowrate,
            minFlowrate: data.min_flowrate
        };
    }

    export type moveOptions = {
        volume: number,
        flowrate: number
    }

    export async function sendMove(options : moveOptions, target : apiTarget = reactorApiTarget) : Promise<void>{
        let opts : apiMessageOptions = {
            url: "/control/cuvette_pump/move",
            method: "POST",
            data: JSON.stringify({
                volume: options.volume,
                flowrate: options.flowrate
            }),
            target: target
        }

        await sendJsonApiMessage(opts);
    }
}
