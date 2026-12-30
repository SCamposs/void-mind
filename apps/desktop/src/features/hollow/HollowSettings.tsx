import { SelectControl } from "../../components/SelectControl";
import { useCompanion } from "./preference";

export function HollowSettings() {
  const { mode, change, saved } = useCompanion();
  return (
    <section className="settings-section">
      <div className="section-title">
        <h2>Hollow</h2>
        <p>Choose how your companion appears on Home and in conversations. Reduced motion keeps Hollow seated.</p>
      </div>
      <SelectControl label="Hollow movement" value={mode} options={[
        { value: "free", label: "Explore when idle" },
        { value: "fixed", label: "Stay by the composer" },
        { value: "off", label: "Hide Hollow" }
      ]} onChange={(value) => {
        if (value === "free" || value === "fixed" || value === "off") change(value);
      }} />
      {!saved && <p role="status">This choice applies only to the current session.</p>}
    </section>
  );
}
