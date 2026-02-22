import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary">
      <div className="w-full max-w-md px-4">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">💬</div>
          <h1 className="text-2xl font-bold text-text-primary">LiveChat</h1>
          <p className="text-text-secondary text-sm mt-1">Real-time messaging, built fast.</p>
        </div>
        <SignIn
          appearance={{
            elements: {
              rootBox: "w-full",
              card: "bg-bg-card border border-bg-border shadow-2xl",
            },
          }}
          afterSignInUrl="/chat"
          redirectUrl="/chat"
        />
      </div>
    </div>
  );
}
