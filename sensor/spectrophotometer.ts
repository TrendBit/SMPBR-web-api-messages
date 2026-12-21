import { isArray, isNumber } from "../../../lib/web-components/other/utils"
import { type apiTarget, ApiUnparsableBody, checkArray, checkNumber, sendJsonApiMessage, type apiMessageOptions } from "../apiMessageBase"
import { reactorApiTarget } from "../apiMessageConfig"

export namespace Sensor_Spectrophotometer{

    export type measureAllResult = {
        samples: {
            channel:number,
            relative_value: number,
            absolute_value: number
        }[]
    }
    
    export async function sendMeasureAll(target : apiTarget = reactorApiTarget) : Promise<measureAllResult>{
        let opts : apiMessageOptions = {
            url: "/sensor/spectrophotometer/measure_all",
            method: "POST",
            target: target
        }
        let result = await sendJsonApiMessage(opts)
    
        let data: {
            samples: {
                channel: number,
                relative_value: number,
                absolute_value: number
            }[]
        } = result.jsonValue
    
        checkArray(data,"samples",(element : any)=>{
            checkNumber(element,"channel",opts);
            checkNumber(element,"relative_value",opts);
            checkNumber(element,"absolute_value",opts);
            return true;
        },opts)
    
        return data
    }

    export type channelInfoResult = {
        channel: number,
        peakWavelength: number,
        halfIntensityPeakWidth: number
    }

    export async function sendChannelInfo(channel : number, target : apiTarget = reactorApiTarget) : Promise<channelInfoResult>{
        if (!Number.isInteger(channel) || channel < 0 || channel > 255) {
            throw Error("channel must be between 0 and 255")
        }

        let opts : apiMessageOptions = {
            url: "/sensor/spectrophotometer/channel_info/" + channel.toString(),
            target: target
        }

        let result = await sendJsonApiMessage(opts);
        let data = result.jsonValue;

        checkNumber(data,"channel",opts);
        checkNumber(data,"peak_wavelength",opts);
        checkNumber(data,"half_intensity_peak_width",opts);

        return {
            channel: data.channel,
            peakWavelength: data.peak_wavelength,
            halfIntensityPeakWidth: data.half_intensity_peak_width
        }
    }
}
