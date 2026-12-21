import { instanceToIndex, type moduleInstancesType } from "../../common-types/Module";
import { type apiTarget, checkNumber, sendJsonApiMessage, type apiMessageOptions } from "../apiMessageBase"
import { reactorApiTarget } from "../apiMessageConfig";

export namespace Pumps{
    export function getPumpUrl(instance : moduleInstancesType, index : number | undefined, endpoint : string){
        const instanceIndex = instanceToIndex[instance];

        if(instanceIndex === 0){
            throw Error("invalid pump instance");
        }
        if(index !== undefined){
            return `/pumps/${instanceIndex}/${endpoint}/${index}`
        }else{
            return `/pumps/${instanceIndex}/${endpoint}`
        }
    }

    export interface pumpsOptions {
        instance : moduleInstancesType,
        pumpIndex : number
    }

    export type infoResult = {
        maxFlowrate: number
        minFlowrate: number
    }

    export async function sendInfo(options : pumpsOptions, target : apiTarget = reactorApiTarget) : Promise<infoResult>{
        let opts : apiMessageOptions= {
            url: getPumpUrl(options.instance,options.pumpIndex,"info"),
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkNumber(data,"max_flowrate",opts);
        checkNumber(data,"min_flowrate",opts);

        return {
            maxFlowrate : data.max_flowrate,
            minFlowrate : data.min_flowrate
        };
    }

    export async function sendStop(options : pumpsOptions, target : apiTarget = reactorApiTarget) : Promise<void>{
        let opts : apiMessageOptions= {
            url: getPumpUrl(options.instance,options.pumpIndex,"stop"),
            target: target
        }

        await sendJsonApiMessage(opts);
    }

    export type moveOptions = pumpsOptions & {
        volume: number,
        flowrate: number
    }

    export async function sendMove(options : moveOptions, target : apiTarget = reactorApiTarget) : Promise<void>{
        let opts : apiMessageOptions= {
            url: getPumpUrl(options.instance,options.pumpIndex,"move"),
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
