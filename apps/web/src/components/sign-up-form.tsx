import AuthForm from "./auth-form";

export default function SignUpForm({ onSwitchToSignIn }: { onSwitchToSignIn: () => void }) {
  return <AuthForm mode="sign-up" onSwitch={onSwitchToSignIn} />;
}
