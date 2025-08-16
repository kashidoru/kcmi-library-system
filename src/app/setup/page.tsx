"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";

export default function SetupPage() {
  const [migrationStatus, setMigrationStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [adminStatus, setAdminStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [importStatus, setImportStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [migrationResult, setMigrationResult] = useState<any>(null);
  const [adminResult, setAdminResult] = useState<any>(null);
  const [importResult, setImportResult] = useState<any>(null);

  const runMigration = async () => {
    setMigrationStatus("loading");
    try {
      const response = await fetch("/api/migrate-db", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();
      setMigrationResult(result);

      if (response.ok) {
        setMigrationStatus("success");
      } else {
        setMigrationStatus("error");
      }
    } catch (error) {
      console.error("Error running migration:", error);
      setMigrationStatus("error");
    }
  };

  const createAdmin = async () => {
    setAdminStatus("loading");
    try {
      const response = await fetch("/api/setup-admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();
      setAdminResult(result);

      if (response.ok) {
        setAdminStatus("success");
      } else {
        setAdminStatus("error");
      }
    } catch (error) {
      console.error("Error creating admin:", error);
      setAdminStatus("error");
    }
  };

  const importData = async () => {
    setImportStatus("loading");
    try {
      const response = await fetch("/api/import-data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();
      setImportResult(result);

      if (response.ok) {
        setImportStatus("success");
      } else {
        setImportStatus("error");
      }
    } catch (error) {
      console.error("Error importing data:", error);
      setImportStatus("error");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">
            KCMI Library System Setup
          </h1>
          <p className="text-gray-600 mt-2">
            Database initialization and data import
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-blue-600" />
              Step 1: Run Database Migration
            </CardTitle>
            <CardDescription>
              Create the database tables and schema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={runMigration}
              disabled={migrationStatus === "loading"}
              className="w-full"
            >
              {migrationStatus === "loading" && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Run Database Migration
            </Button>

            {migrationStatus === "success" && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Database migration completed successfully! Tables are now
                  created.
                </AlertDescription>
              </Alert>
            )}

            {migrationStatus === "error" && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Error running database migration. Please try again.
                </AlertDescription>
              </Alert>
            )}

            {migrationResult && (
              <div className="bg-gray-100 p-4 rounded-lg">
                <pre className="text-sm overflow-auto">
                  {JSON.stringify(migrationResult, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Step 2: Create Admin User
            </CardTitle>
            <CardDescription>
              Create a system administrator account to access the library system
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={createAdmin}
              disabled={adminStatus === "loading"}
              className="w-full"
            >
              {adminStatus === "loading" && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Create Admin User
            </Button>

            {adminStatus === "success" && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Admin user created successfully! You can now log in with:
                  <br />
                  <strong>Email:</strong> admin@kcmi.edu.ph
                  <br />
                  <strong>Password:</strong> admin123
                </AlertDescription>
              </Alert>
            )}

            {adminStatus === "error" && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Error creating admin user. Please try again.
                </AlertDescription>
              </Alert>
            )}

            {adminResult && (
              <div className="bg-gray-100 p-4 rounded-lg">
                <pre className="text-sm overflow-auto">
                  {JSON.stringify(adminResult, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-blue-600" />
              Step 3: Import Data
            </CardTitle>
            <CardDescription>
              Import all your existing data from the local database
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={importData}
              disabled={
                importStatus === "loading" ||
                adminStatus !== "success" ||
                migrationStatus !== "success"
              }
              className="w-full"
            >
              {importStatus === "loading" && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Import All Data
            </Button>

            {importStatus === "success" && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Data imported successfully! Your library system is now ready.
                </AlertDescription>
              </Alert>
            )}

            {importStatus === "error" && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Error importing data. Please try again.
                </AlertDescription>
              </Alert>
            )}

            {importResult && (
              <div className="bg-gray-100 p-4 rounded-lg">
                <pre className="text-sm overflow-auto">
                  {JSON.stringify(importResult, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="text-center">
          <p className="text-sm text-gray-500">
            After completing both steps, you can access your library system at
            the main URL.
          </p>
        </div>
      </div>
    </div>
  );
}
