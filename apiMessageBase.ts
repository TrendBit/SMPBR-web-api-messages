import { isArray, isBoolean, isNull, isNumber, isObject, isString, isValidDateTime } from "../../lib/web-components/other/utils";
import { type apiUploadProgress } from "../common-types/Utility";
import { sendFetchRequest, sendXMLHttpRequest } from "./rawRequestWrappers";

export type onUploadProgressType = (progress: apiUploadProgress) => void

type apiProtocol = "http" | "https"

interface  targetOptions {
    port: number | undefined,
    protocol?: apiProtocol,
    hostname: string,
    data: BodyInit | undefined;
    method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

    timeout: number;
    contentType: string;

    validStatusCodes: number[]
    headers?: Record<string, string>
    
    onUploadProgress?: onUploadProgressType;
    useXHRonly?: boolean
}

function detectProtocol(): apiProtocol {
    if (typeof window !== "undefined" && window.location.protocol === "https:") {
        return "https"
    }
    return "http"
}

function detectPort(): number | undefined {
    if (typeof window === "undefined" || window.location.port === "") {
        return undefined
    }
    const port = Number(window.location.port)
    return Number.isNaN(port) ? undefined : port
}

function getApiMessageProtocol(options: apiMessageOptions): apiProtocol {
    return options.protocol ?? options.target.protocol ?? detectProtocol()
}

function getApiMessageUrl(options: apiMessageOptions): string {
    const target = options.target;
    const url = options.url;
    const port = options.port ?? target.port ?? detectPort();
    const protocol = getApiMessageProtocol(options);
    const hostname = options.hostname ?? target.hostname;

    return protocol + "://" +
        hostname +
        ( (port !== undefined) ?
            (":" + port.toString())
            : ""
        ) +
        url;
}

function getApiMessageHeaders(options: apiMessageOptions): Record<string, string> {
    return { ...(options.target.headers), ...(options.headers ?? {}) }
}

export interface apiTarget extends targetOptions{
    name: string;
    onSendModifier?: (options: apiMessageOptions) => (apiMessageOptions | Promise<apiMessageOptions>),
    onRecieveModifier?: (options: apiMessageOptions, response: Response) => (Response | Promise<Response>),
    onRecieveJsonModifier?: (options: apiMessageOptions, response: apiMessageJsonResult) => (apiMessageJsonResult | Promise<apiMessageJsonResult>),
    onRecieveTextModifier?: (options: apiMessageOptions, response: apiMessageTextResult) => (apiMessageTextResult | Promise<apiMessageTextResult>)
}

export interface apiMessageOptions extends Partial<targetOptions>{
    target: apiTarget;
    url : string;
}


export class ApiMessageError extends Error {
    constructor(options: apiMessageOptions, message: string) {
        const target = options.target;
        const method = options.method ?? target.method;
        const fullUrl = getApiMessageUrl(options);
        
        super(`(${target.name})-> ${fullUrl} [${method}]: ${message}`);
        this.stack = "";
        this.name = "ApiMessageError";
    }
}

export class ApiConnectionError extends ApiMessageError {
  constructor(options: apiMessageOptions) {
    super(options,`connection failed`);
    this.name = "ApiConnectionError";
  }
}

export class ApiInvalidStatusCodeError extends ApiMessageError {
  responseMessage : string | undefined;
  constructor(options: apiMessageOptions, status : number, responseMessage ?: string) {
    const apiResponseText = (responseMessage!==undefined)?`api responded with a message: "${responseMessage}"`:"no details";
    super(options,`invalid status code: ${status}, ${apiResponseText}`);
    this.name = "ApiInvalidStatusCodeError";
    this.responseMessage = responseMessage;
  }
}

export class ApiUnparsableJsonBody extends ApiMessageError{
  constructor(options:apiMessageOptions){
    super(options,`unparsable body (should be JSON)`);
    this.name = "ApiUnparsableJsonBody";
  }
}

export class ApiUnparsableTextBody extends ApiMessageError{
  constructor(options:apiMessageOptions){
    super(options,`unparsable body (should be Text)`);
    this.name = "ApiUnparsableTextBody";
  }
}

export class ApiUnparsableBody extends ApiMessageError{
  constructor(options:apiMessageOptions, message:string){
    super(options,`unparsable body ${message}`);
    this.name = "ApiUnparsableBody";
  }
}

export type apiMessageJsonResult = {
  response: Response,
  jsonValue: any
}

export async function sendApiMessage(options: apiMessageOptions) {
    if (options.target.onSendModifier !== undefined) {
        options = await options.target.onSendModifier(options)
    }
    
    const target = options.target;
    const method = options.method ?? target.method
    const returnCodes = options.validStatusCodes ?? target.validStatusCodes
    const contentType = options.contentType ?? target.contentType
    const data = options.data ?? target.data
    const timeout = options.timeout ?? target.timeout
    const onUploadProgress = options.onUploadProgress ?? target.onUploadProgress
    const useXHRonly = options.useXHRonly ?? target.useXHRonly

    const url_full = getApiMessageUrl(options);
    const headers = getApiMessageHeaders(options)

    let response : Response;

    if (onUploadProgress !== undefined || useXHRonly) {
        try {
            response = await sendXMLHttpRequest(
                options,
                url_full,
                method,
                data,
                timeout,
                contentType,
                headers,
                onUploadProgress
            );
        } catch(error){
            if (error instanceof ApiMessageError) {
                throw error;
            }
            throw new ApiConnectionError(options);
        }
    } else {
        try {
            response = await sendFetchRequest(
                options,
                url_full,
                method,
                data,
                timeout,
                contentType,
                headers
            )
        } catch(error){
            throw new ApiConnectionError(options);
        }
    }

    if (returnCodes.includes(response.status)) {
        if (target.onRecieveModifier) {
            response = await target.onRecieveModifier(options,response);
        }
        return response;
    }else{
        let responseMessage : string | undefined = undefined;
        try {
            const body = await response.json();
            const detail = body?.["detail"];
            if (isString(detail)) {
                responseMessage = detail;
            } else if (isArray(detail) && detail.length > 0) {
                const detailMessage = detail[0]?.["msg"];
                if (isString(detailMessage)) {
                    responseMessage = detailMessage;
                }
            }
            if (responseMessage === undefined) {
                const potentialMessage = body?.["message"];
                if (isString(potentialMessage)) {
                    responseMessage = potentialMessage;
                }
            }
        } catch (error) {

        }
        throw new ApiInvalidStatusCodeError(options,response.status,responseMessage);
    }
}

export async function sendJsonApiMessage(options:apiMessageOptions) : Promise<apiMessageJsonResult>{
    let response = await sendApiMessage(options)
    try {
        let jsonParsed = await response.json();
        if (options.target.onRecieveJsonModifier) {
            return await options.target.onRecieveJsonModifier(options,{
                response: response,
                jsonValue: jsonParsed
            })
        }
        return {
            response: response,
            jsonValue: jsonParsed
        };
    } catch (error) {
      throw new ApiUnparsableJsonBody(options);
    }
}

export type apiMessageTextResult = {
  response: Response,
  textValue: string
}

export async function sendTextApiMessage(options: apiMessageOptions): Promise<apiMessageTextResult> {
    let response = await sendApiMessage(options)
    try {
        let textParsed = await response.text();
        if (options.target.onRecieveTextModifier) {
            return await options.target.onRecieveTextModifier(options,{
                response: response,
                textValue: textParsed
            })
        }
        return {
            response: response,
            textValue: textParsed
        };
    } catch (error) {
        throw new ApiUnparsableTextBody(options);
    }
}


export function checkNumber(value: any, key:string, options : apiMessageOptions){
    if(!isNumber(value[key])){
        throw new ApiUnparsableBody(options,`response shoud contain a number: ${key}`);
    }
}

export function checkArray(value: any, key:string, checkElement: (element : any)=>boolean, options : apiMessageOptions){
    let values : any[] = value[key]

    if(!isArray(values)){
        throw new ApiUnparsableBody(options,`should contain ${key} array`)
    }

    for(let i = 0; i<values.length; i++){
        if(!checkElement(values[i])){
          throw new ApiUnparsableBody(options,`element in ${key} is unparsable`)
        }
    }
}

export function checkBoolean(value: any, key:string, options : apiMessageOptions){
    if(!isBoolean(value[key])){
        throw new ApiUnparsableBody(options,`response should contain a boolean: ${key}`)
    }
}

export function checkString(value: any, key:string, options : apiMessageOptions){
    if(!isString(value[key])){
        throw new ApiUnparsableBody(options,`response should contain a string: ${key}`)
    }
}

export function checkStringEnum(value: any, key:string, possibleValues: readonly string[], options : apiMessageOptions){
    checkString(value,key,options);
    if(!possibleValues.includes((value[key] as string))){
        throw new ApiUnparsableBody(options,`response should contain an enum: ${key}`)
    }
}

export function checkTimestamp(value: any, key:string, options: apiMessageOptions){
    if(!isValidDateTime(value[key])){
        throw new ApiUnparsableBody(options,`response should contain a timestamp: ${key}`)
    }
}


export function checkNull(value: any, key: string, options: apiMessageOptions){
    if(!isNull(value[key])){
      throw new ApiUnparsableBody(options,`response should contain a null: ${key}`)
    }
}

export function checkObject(value: any, key: string, objectKeys: string[], options: apiMessageOptions) {
    let object : any = value[key]
    
    if (!isObject(object)) {
        throw new ApiUnparsableBody(options, `response should contain an object: ${key}`)
    }
    for (let subKey of objectKeys) {
        if (!object.hasOwnProperty(subKey)) {
            throw new ApiUnparsableBody(options, `response should contain an object: ${key}, with key: ${subKey}`)
        }
    }
}
