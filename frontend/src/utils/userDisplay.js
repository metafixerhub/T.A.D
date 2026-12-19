export const getUserDisplayName = (user) => {
  if (!user) return 'Student';
  if (user.email === 'Passkey') return 'Passkey /';
  if (user.email) return user.email.split('@')[0];
  if (user.displayName) return user.displayName;
  if (user.phoneNumber) return user.phoneNumber;
  return 'Student';
};

export const getUserIdentifier = (user) => {
  if (!user) return 'Student';
  return user.email || user.phoneNumber || user.displayName || 'Student';
};
