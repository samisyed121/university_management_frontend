import { FaChevronDown } from 'react-icons/fa'

function SelectInput({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  error,
  required = false,
  disabled = false,
  helperText,
  includeEmpty = true,
  className = '',
}) {
  const selectId = name ? `field-${name}` : undefined

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-sm font-medium text-slate-700 mb-1.5"
        >
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          disabled={disabled}
          className={`w-full appearance-none rounded-xl border bg-white py-2.5 pl-3.5 pr-9 text-sm text-slate-900 shadow-xs transition outline-none disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed ${
            error
              ? 'border-rose-300 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10'
              : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
          }`}
        >
          {includeEmpty && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const optionValue = typeof opt === 'object' ? opt.value : opt
            const optionLabel = typeof opt === 'object' ? opt.label : opt
            const optionDisabled = typeof opt === 'object' ? opt.disabled : false
            return (
              <option key={optionValue} value={optionValue} disabled={optionDisabled}>
                {optionLabel}
              </option>
            )
          })}
        </select>
        <FaChevronDown
          size={11}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : helperText ? (
        <p className="mt-1.5 text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  )
}

export default SelectInput
