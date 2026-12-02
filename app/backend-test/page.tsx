"use client";

import { useState } from "react";

export default function BackendTestPage() {
    const [result, setResult] = useState("");
    const [loading, setLoading] = useState(false);

    const testBackend = async () => {
        setLoading(true);
        setResult("");

        try {
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/health`
            );

            if (!response.ok) {
                throw new Error("Backend connection failed");
            }

            const data = await response.json();
            setResult(JSON.stringify(data, null, 2));
        } catch {
            setResult("Unable to connect to Python backend.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen bg-[#F8F7F2] px-6 py-32">
            <div className="mx-auto max-w-2xl rounded-2xl bg-white p-10 shadow-sm">
                <h1 className="mb-4 text-3xl font-semibold text-[#14291c]">
                    Kerala Explorer Backend Test
                </h1>

                <p className="mb-8 text-gray-600">
                    Test the connection between Next.js and Python FastAPI.
                </p>

                <button
                    onClick={testBackend}
                    disabled={loading}
                    className="rounded-lg bg-[#14291c] px-6 py-3 text-white transition hover:bg-[#A27C45] disabled:opacity-50"
                >
                    {loading ? "Connecting..." : "Test Backend Connection"}
                </button>

                {result && (
                    <pre className="mt-6 overflow-auto rounded-lg bg-gray-100 p-5 text-sm text-[#14291c]">
                        {result}
                    </pre>
                )}
            </div>
        </main>
    );
}