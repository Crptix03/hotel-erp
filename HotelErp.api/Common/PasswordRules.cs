namespace HotelErp.Api.Common;

public static class PasswordRules
{
    // 8 to 100 characters, at least one letter and one digit
    public static bool IsStrong(string? password) =>
        !string.IsNullOrEmpty(password)
        && password.Length is >= 8 and <= 100
        && password.Any(char.IsLetter)
        && password.Any(char.IsDigit);
}