import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { LogIn } from "@/components/log-in";
import { SignUp } from "@/components/sign-up";
import { lastEmail, openSession } from "@/lib/user";

/** Everything a signed-out person can see. */
export function Welcome() {
  const [signingUp, setSigningUp] = useState(false);
  /** Typed while signing up, or used the last time. */
  const [email, setEmail] = useState(lastEmail);
  const router = useRouter();

  const enter = (id: string) => {
    void router.navigate({ to: "/" });
    openSession(id);
  };

  return signingUp ? (
    <SignUp
      onBack={() => setSigningUp(false)}
      onLogIn={(typed) => {
        setEmail(typed);
        setSigningUp(false);
      }}
      onDone={enter}
    />
  ) : (
    <LogIn startEmail={email} onSignUp={() => setSigningUp(true)} onDone={enter} />
  );
}
