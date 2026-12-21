import { type apiTarget, checkBoolean, checkString, sendJsonApiMessage, type apiMessageOptions } from "../apiMessageBase"
import { reactorApiTarget } from "../apiMessageConfig";

export namespace Manager{
    export type managedResult = {
        managerId : string,
        managed : boolean
    }

    export async function sendManaged(target : apiTarget = reactorApiTarget) : Promise<managedResult>{
        let opts : apiMessageOptions = {
            url: "/manager/managed",
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkString(data,"manager_id",opts);
        checkBoolean(data,"managed",opts);

        return {
            managerId: data.manager_id,
            managed: data.managed
        };
    }

    export type setManagedOptions = {
        managerId : string,
        managed : boolean
    }

    export async function setManaged(options : setManagedOptions, target : apiTarget = reactorApiTarget) : Promise<void>{
        let opts : apiMessageOptions = {
            url: "/manager/managed",
            method: "POST",
            data: JSON.stringify({
                manager_id: options.managerId,
                managed: options.managed
            }),
            target: target
        }

        await sendJsonApiMessage(opts);
    }

    export type controlledResult = {
        managerId : string,
        controlled : boolean
    }

    export async function sendControlled(target : apiTarget = reactorApiTarget) : Promise<controlledResult>{
        let opts : apiMessageOptions = {
            url: "/manager/controlled",
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkString(data,"manager_id",opts);
        checkBoolean(data,"controlled",opts);

        return {
            managerId: data.manager_id,
            controlled: data.controlled
        };
    }

    export type setControlledOptions = {
        managerId : string,
        controlled : boolean
    }

    export async function setControlled(options : setControlledOptions, target : apiTarget = reactorApiTarget) : Promise<void>{
        let opts : apiMessageOptions = {
            url: "/manager/controlled",
            method: "POST",
            data: JSON.stringify({
                manager_id: options.managerId,
                controlled: options.controlled
            }),
            target: target
        }

        await sendJsonApiMessage(opts);
    }
}
