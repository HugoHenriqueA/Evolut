import AuthForm from "./auth-form";

export default function SignInForm({ onSwitchToSignUp }: { onSwitchToSignUp: () => void }) {
  return <AuthForm mode="sign-in" onSwitch={onSwitchToSignUp} />;
}
