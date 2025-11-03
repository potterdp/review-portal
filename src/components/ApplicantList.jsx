// Displays the list of applicants.
// Also highlights applicants that have all scores submitted (green)

import React from "react";

function ApplicantList({ applicants, onSelect, completed = [] }) {
  return (
    <div>
      <h3>Applicants</h3>
      {applicants.map((app, index) => {
        const isDone = completed.includes(app.encrypted_cwid);

        return (
          <button
            key={app.id}
            onClick={() => onSelect(index)}
            style={{
              display: "block",
              marginBottom: 10,
              padding: 12,
              width: "100%",
              textAlign: "left",
              border: "1px solid #ddd",
              borderRadius: 8,
              backgroundColor: isDone ? "#e6ffe6" : "white", // Green if scored
            }}
          >
            <strong>
              {isDone ? "✅ " : "🕓 "}Applicant {index + 1}
            </strong>
            <div style={{ fontSize: "0.9em", marginTop: 4 }}>
              📘 GPA: {app.gpa ?? "N/A"} | 📐 Math GPA: {app.math_gpa ?? "N/A"}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default ApplicantList;
