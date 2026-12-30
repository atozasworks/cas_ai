import React, { useState, useRef, useEffect, useId, useMemo } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import './SearchableDropdown.css';

export default function SearchableDropdown({
  options = [],
  value = '',
  onChange,
  placeholder = 'Select…',
  required = false,
  disabled = false,
  allowCustom = false,
  className = '',
  emptyMessage = 'No matches found',
  /** An option that stays in the list whatever is searched for, such as "Other". */
  pinned = '',
  /** The options are names (makes, models): they are shown as they are in every language. */
  keepNames = false,
}) {
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  const normalizedOptions = useMemo(
    () => options.filter(Boolean),
    [options]
  );

  const filtered = useMemo(() => {
    const term = (open ? query : '').trim().toLowerCase();
    if (!term) return normalizedOptions;
    return normalizedOptions.filter((opt) => opt === pinned || opt.toLowerCase().includes(term));
  }, [normalizedOptions, open, query, pinned]);

  useEffect(() => {
    if (!open) setQuery(value || '');
  }, [value, open]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  /** The list opens complete: what is chosen shows as the hint, and typing searches. */
  const openDropdown = () => {
    if (disabled) return;
    setOpen(true);
    setQuery(allowCustom ? value || '' : '');
  };

  const closeDropdown = () => setOpen(false);

  const toggleDropdown = () => {
    if (disabled) return;
    if (open) {
      closeDropdown();
      inputRef.current?.blur();
    } else {
      openDropdown();
      inputRef.current?.focus();
    }
  };

  const selectOption = (opt) => {
    onChange(opt, query.trim());
    setQuery(opt);
    closeDropdown();
  };

  const handleFocus = () => {
    if (disabled) return;
    openDropdown();
  };

  const handleChange = (e) => {
    const next = e.target.value;
    setQuery(next);
    if (allowCustom) onChange(next);
    if (!open) setOpen(true);
  };

  const handleBlur = () => {
    window.setTimeout(() => {
      closeDropdown();
      if (!allowCustom) {
        if (value && !normalizedOptions.includes(value)) {
          onChange('');
          setQuery('');
        } else {
          setQuery(value || '');
        }
      } else {
        setQuery(value || '');
      }
    }, 180);
  };

  const handleWrapperMouseDown = (e) => {
    if (disabled) return;
    if (e.target.closest('.searchable-dropdown-menu')) return;
    if (e.target.closest('.searchable-dropdown-toggle')) return;
    if (open) return;
    e.preventDefault();
    openDropdown();
    inputRef.current?.focus();
  };

  const displayValue = open ? query : (value || '');

  return (
    <div
      ref={wrapperRef}
      className={`searchable-dropdown ${open ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${className}`.trim()}
      onMouseDown={handleWrapperMouseDown}
    >
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        className="searchable-dropdown-input"
        placeholder={open && value && !allowCustom ? value : placeholder}
        value={displayValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        required={required}
        disabled={disabled}
        autoComplete="off"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-autocomplete="list"
        aria-controls={listboxId}
        readOnly={disabled}
      />
      <button
        type="button"
        className="searchable-dropdown-toggle"
        onMouseDown={(e) => e.preventDefault()}
        onClick={toggleDropdown}
        disabled={disabled}
        tabIndex={-1}
        aria-label="Toggle options"
      >
        <FiChevronDown className="searchable-dropdown-chevron" aria-hidden />
      </button>

      {open && !disabled && (
        <ul id={listboxId} className="searchable-dropdown-menu" role="listbox">
          {filtered.length > 0 ? (
            filtered.map((opt) => (
              <li
                key={opt}
                role="option"
                aria-selected={opt === value}
                className={opt === value ? 'is-selected' : ''}
                translate={keepNames && opt !== pinned ? 'no' : undefined}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectOption(opt)}
              >
                {opt}
              </li>
            ))
          ) : allowCustom && query.trim() ? (
            <li
              className="searchable-dropdown-custom"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectOption(query.trim())}
            >
              Use &ldquo;{query.trim()}&rdquo;
            </li>
          ) : (
            <li className="searchable-dropdown-empty">{emptyMessage}</li>
          )}
        </ul>
      )}
    </div>
  );
}
