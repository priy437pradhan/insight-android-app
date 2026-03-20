import { Buffer } from "buffer";

export const encodePayload = (payload: Record<string, any>): string => {
  return Buffer.from(JSON.stringify(payload)).toString("base64");
};

export const formDataToObject = (
  formData: Record<string, any>,
): Record<string, any> => {
  return { ...formData };
};
