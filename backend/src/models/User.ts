import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { HydratedDocument, Model, Schema, model } from "mongoose";

import { config } from "../config.js";

export interface IUser {
  name: string;
  email: string;
  password: string;
  refreshToken?: string | null;
}

export interface IUserMethods {
  isPasswordCorrect(password: string): Promise<boolean>;
  generateAccessToken(): string;
  generateRefreshToken(): string;
}

type UserModel = Model<IUser, {}, IUserMethods>;

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    refreshToken: {
      type: String,
      select: false,
      default: null,
    },
  },
  { timestamps: true },
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordCorrect = async function (
  this: HydratedDocument<IUser, IUserMethods>,
  password: string,
) {
  return bcrypt.compare(password, this.password);
};

userSchema.methods.generateAccessToken = function (
  this: HydratedDocument<IUser, IUserMethods>,
) {
  return jwt.sign(
    {
      _id: this._id,
      name: this.name,
      email: this.email,
    },
    config.accessTokenSecret,
    { expiresIn: config.accessTokenExpiry as jwt.SignOptions["expiresIn"] },
  );
};

userSchema.methods.generateRefreshToken = function (
  this: HydratedDocument<IUser, IUserMethods>,
) {
  return jwt.sign(
    {
      _id: this._id,
    },
    config.refreshTokenSecret,
    { expiresIn: config.refreshTokenExpiry as jwt.SignOptions["expiresIn"] },
  );
};

export const User = model<IUser, UserModel>("User", userSchema);
