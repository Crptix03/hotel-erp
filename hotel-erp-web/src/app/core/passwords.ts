export function passwordProblem(password: string): string {
  if (password.length < 8 || password.length > 100) {
    return 'The password must be 8 to 100 characters.';
  }
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
    return 'The password needs at least one letter and one digit.';
  }
  return '';
}