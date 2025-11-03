// Displays single applicant details, essays, and scoring form
// Handles autosaving to Supabase + loading previous reviewer scores

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "../supabaseClient";
import { QUESTIONS } from "../questions";

function ApplicantDetail({ applicants, index, onBack, onNext, onPrevious }) {
  const applicant = applicants[index];

  // Local state for scores:
  const [scores, setScores] = useState({
    q1_score: null,
    q2_score: null,
    q3_score: null,
    q4_score: null,
    q5_score: null,
    overall_score: null,
  });
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [reviewerId, setReviewerId] = useState(null);

  // Header label for navigation ("Applicant 3 of 20")
  const label = useMemo(
    () => `Applicant ${index + 1} of ${applicants.length}`,
    [index, applicants.length]
  );

  // Load the logged-in user (reviewer) ID
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setReviewerId(data.user?.id ?? null);
    });
  }, []);

  // Reset score state when switching applicants
  useEffect(() => {
    setScores({
      q1_score: null,
      q2_score: null,
      q3_score: null,
      q4_score: null,
      q5_score: null,
      overall_score: null,
    });
    setLoaded(false);
  }, [applicant.encrypted_cwid]);

  // Load existing scores from db
  useEffect(() => {
    if (!reviewerId || !applicant?.encrypted_cwid) return;

    supabase
      .from("scores")
      .select("q1_score, q2_score, q3_score, q4_score, q5_score, overall_score")
      .eq("reviewer_id", reviewerId)
      .eq("applicant_id", applicant.encrypted_cwid)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setScores(data);
        setLoaded(true);
      });
  }, [reviewerId, applicant.encrypted_cwid]);

  // Autosave when scores change
  useEffect(() => {
    if (!loaded || !reviewerId || !applicant?.encrypted_cwid) return;

    const timeout = setTimeout(async () => {
      setSaving(true);
      const payload = {
        reviewer_id: reviewerId,
        applicant_id: applicant.encrypted_cwid,
        ...scores,
      };

      const { error } = await supabase
        .from("scores")
        .upsert(payload, { onConflict: "reviewer_id,applicant_id" });

      if (error) console.error("Error saving score:", error);
      setSaving(false);
    }, 400);

    return () => clearTimeout(timeout);
  }, [scores, loaded, reviewerId, applicant.encrypted_cwid]);

  // Update score when radio input is changed
  function updateScore(questionKey, value) {
    setScores((prev) => ({ ...prev, [questionKey]: value }));
  }

  if (!applicant) return <p>No applicant data.</p>;

  return (
    <div>
      <h3>{label}</h3>
      <p>
        <strong>GPA:</strong> {applicant.gpa ?? "N/A"} |{" "}
        <strong>Math GPA:</strong> {applicant.math_gpa ?? "N/A"}
      </p>
      <hr />

      <h4>Essay Responses & Scoring</h4>

      {/* Loop through questions 1-5 */}
      {Object.entries(QUESTIONS).map(([key, prompt], idx) => (
        <div key={key} style={{ marginBottom: 20 }}>
          <p>
            <strong>{idx + 1}. {prompt}</strong>
          </p>
         {/* Only show applicant response if it exists AND 
                this is not the overall_score question */}
          {key !== "overall_score" && (
            <p style={{ whiteSpace: "pre-wrap" }}>
              {applicant[key.replace("_score", "")] || "No response provided."}
            </p>
          )}

          {/* Score selection: 0 to 5 */}
          <div>
            {[0, 1, 2, 3, 4, 5].map((num) => (
              <label key={num} style={{ marginRight: 12 }}>
                <input
                  type="radio"
                  name={key}
                  value={num}
                  checked={scores[key] === num}
                  onChange={() => updateScore(key, num)}
                />
                {num}
              </label>
            ))}
          </div>
        </div>
      ))}

      <p style={{ fontSize: "0.85em", color: "gray" }}>
        {saving ? "💾 Saving…" : loaded ? "✅ Saved" : "Loading…"}
      </p>

      {/* Navigation buttons */}
      <div style={{ marginTop: 20 }}>
        <button onClick={onPrevious} disabled={index === 0}>
          ← Previous
        </button>
        <button onClick={onBack} style={{ margin: "0 10px" }}>
          ⬅ Back to List
        </button>
        <button onClick={onNext} disabled={index === applicants.length - 1}>
          Next →
        </button>
      </div>
    </div>
  );
}

export default ApplicantDetail;
