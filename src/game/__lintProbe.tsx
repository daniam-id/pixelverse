import { useState } from 'react';

export function LintProbe() {
  if (Math.random() > 0.5) {
    useState(0);
  }
  return null;
}
