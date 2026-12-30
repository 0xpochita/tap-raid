import dynamic from "next/dynamic";

export const LoginDialog = dynamic(() =>
  import("./login-dialog").then((module) => module.LoginDialog),
);
