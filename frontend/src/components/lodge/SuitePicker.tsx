import { suites, type Suite } from "@/data/lodge";

type SuitePickerProps = { selectedSuiteId: string; onSelect: (suite: Suite) => void };

export default function SuitePicker({ selectedSuiteId, onSelect }: SuitePickerProps) {
  return (
    <label className="form-label">Room Type
      <div className="suite-options">
        {suites.map((suite) => <button
          key={suite.id}
          type="button"
          className={`suite-option ${selectedSuiteId === suite.id ? "selected" : ""}`}
          onClick={() => onSelect(suite)}
        >
          <span><strong>{suite.name}</strong><small>Availability confirmed by the lodge</small></span>
          <b>Enquire</b>
        </button>)}
      </div>
    </label>
  );
}
