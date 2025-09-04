"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const Templates: React.FC = () => {
  const router = useRouter();

  useEffect(() => {
    // Redirect to manage templates page
    router.push('/templates/manage');
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>
  );
};

export default Templates;
