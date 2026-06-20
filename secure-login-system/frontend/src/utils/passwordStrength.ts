export interface PasswordStrength {
  score: number; // 0-5
  label: string;
  color: string;
}

export const getPasswordStrength = (password: string): PasswordStrength => {
  if (!password) return { score: 0, label: '', color: '#3a5068' };
  let score = 0;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[@$!%*?&^#]/.test(password)) score++;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'];
  const colors = ['#3a5068', '#ff4d6d', '#ff4d6d', '#ffb300', '#00e676', '#00e676'];
  return { score, label: labels[score], color: colors[score] };
};
