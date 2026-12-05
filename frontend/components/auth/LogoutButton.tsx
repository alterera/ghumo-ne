"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { logoutAction } from "@/app/actions/auth";

export function LogoutButton() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      onClick={async () => {
        await logoutAction();
        router.replace("/");
        router.refresh();
      }}
    >
      Log out
    </Button>
  );
}
