// Main App Component
// Handles authentication, email restrictions, applicant retrieval,
// and navigation between list/detail views.

import React, { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { allowedEmails } from "./allowedEmails";
import ApplicantList from "./components/ApplicantList";
import ApplicantDetail from "./components/ApplicantDetail";

function App() {
  // === Global App State ===
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [applicants, setApplicants] = useState([]); // all applicants from database
  const [selectedIndex, setSelectedIndex] = useState(null); // which applicant index is being viewed
  const [completedApplicants, setCompletedApplicants] = useState([]); // encrypted CWIDs that are fully scored

  // === AUTH SETUP — runs once when app loads ===
  useEffect(() => {
    // Listen for sign-in / sign-out only using onAuthStateChange
    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        const userEmail = newSession?.user?.email?.toLowerCase();

        if (userEmail && !allowedEmails.includes(userEmail)) {
          // Not authorized → log them out, clear email
          alert("You are not authorized to access this portal. Please use an approved email.");
          await supabase.auth.signOut();
          setSession(null);
          setEmail("");
        } else {
          // Authorized or logged out
          setSession(newSession);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

// === FETCH APPLICANT'S SUBMISSIONS===
  useEffect(() => {
    if (!session) return;
    supabase
      .from("applicants")
      .select("id, encrypted_cwid, gpa, math_gpa, q1, q2, q3, q4, q5")
      .then(({ data, error }) => {
        if (error) console.error(error);
        else setApplicants(data || []);
      });
  }, [session]);

  // === FETCH COMPLETED APPLICANT SCORES ===
  // Called initially and also manually when returning from detail view.
  async function fetchCompleted() {
    const user = await supabase.auth.getUser();
    if (!user.data.user) return;

    const { data, error } = await supabase
      .from("scores")
      .select("applicant_id, q1_score, q2_score, q3_score, q4_score, q5_score")
      .eq("reviewer_id", user.data.user.id);

    if (error) {
      console.error("Error fetching completed scores:", error);
      return;
    }

    const done = (data || [])
      .filter(
        (row) =>
          row.q1_score !== null &&
          row.q2_score !== null &&
          row.q3_score !== null &&
          row.q4_score !== null &&
          row.q5_score !== null &&
          row.overall_score !== null
      )
      .map((row) => row.applicant_id);

    setCompletedApplicants(done);
  }

  // Fetch completed list whenever applicants OR session change
  useEffect(() => {
    if (session) fetchCompleted();
  }, [session, applicants]);

  // === LOGIN HANDLER (Magic Link) ===
  async function handleLogin() {
    if (!email) return alert("Enter an email.");
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) alert(error.message);
    else alert("Magic link sent from Supabase! Check your email.");
  }

  // === LOGOUT ===
  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setSelectedIndex(null);
  }

  // === UNAUTHENTICATED VIEW (LOGIN SCREEN) ===
  if (!session) {
    return (
      <div style={{ padding: 20, maxWidth: 400, margin: "0 auto" }}>
        <h2>Math Excellence Scholarship Review Portal</h2>
        <input
          type="email"
          placeholder="your.email@collin.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value.toLowerCase())}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              handleLogin();  // Trigger login when pressing Enter
            }
          }}
          style={{ width: "100%", marginBottom: 12, padding: 8 }}
        />

        <button onClick={handleLogin}>Send Magic Link</button>
      </div>
    );
  }

  // === AUTHENTICATED VIEW ===
  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h2>Welcome, {session.user.email}</h2>
        <button onClick={handleLogout}>Log Out</button>
      </div>

      {selectedIndex === null ? (
        // Applicant list view
        <ApplicantList
          applicants={applicants}
          onSelect={setSelectedIndex}
          completed={completedApplicants}
        />
      ) : (
        // Applicant detail view
        <ApplicantDetail
          applicants={applicants}
          index={selectedIndex}
          onBack={() => {
            fetchCompleted();       // Refresh completed status immediately
            setSelectedIndex(null); // Return to list
          }}
          onNext={() =>
            setSelectedIndex((i) => (i < applicants.length - 1 ? i + 1 : i))
          }
          onPrevious={() => setSelectedIndex((i) => (i > 0 ? i - 1 : i))}
        />
      )}
    </div>
  );
}

export default App;
