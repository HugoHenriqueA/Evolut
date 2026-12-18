import AuthForm, { type SignupState } from "./auth-form";

export default function SignUpForm({ onSwitchToSignIn, onSignupState }: {
  onSwitchToSignIn: () => void;
  onSignupState: (state: SignupState) => void;
}) {
  return <AuthForm mode="sign-up" onSwitch={onSwitchToSignIn} onSignupState={onSignupState} />;
}
