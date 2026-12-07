import { ObjectId } from "mongodb";

export const toId = (id) => (ObjectId.isValid(id) ? new ObjectId(id) : null);

export const getEnvVar = (varName) => {
  if (!process.env[varName]) throw new Error(varName + " is not set");
  else {
    return process.env[varName];
  }
};

export const setSortOrder = (order) => {
  return order === "asc" ? -1 : 1;
};
