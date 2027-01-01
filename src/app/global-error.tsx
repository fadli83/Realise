"use client";

/** Only when the whole app cannot start, for example while the database is waking up. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body style={{ font: "17px/1.6 system-ui, sans-serif", maxWidth: 560, margin: "12vh auto", padding: "0 20px" }}>
        <h1>Realise is not answering</h1>
        <p>This is usually short. Wait a few seconds, then try again. What you saved before is safe.</p>
        <button onClick={() => location.reload()} style={{ font: "inherit", padding: "12px 20px" }}>Try again</button>
      </body>
    </html>
  );
}
