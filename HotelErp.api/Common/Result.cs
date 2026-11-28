namespace HotelErp.Api.Common;

public record Error(string Code, string Message, int Status)
{
    // For old code that only has a status number. We replace these with real codes as we convert.
    public static Error FromStatus(int status, string message)
    {
        var code = status switch
        {
            400 => "Invalid",
            403 => "Forbidden",
            404 => "NotFound",
            409 => "Conflict",
            _ => "Error"
        };
        return new Error(code, message, status);
    }
}

public sealed class Result<T>
{
    public T? Value { get; init; }
    public Error? Error { get; init; }
    public bool IsSuccess => Error is null;

    public static Result<T> Ok(T value) => new() { Value = value };

    public static Result<T> Fail(Error error) => new() { Error = error };
    public static Result<T> Fail(string code, string message, int status) => Fail(new Error(code, message, status));
    public static Result<T> Fail(int status, string message) => Fail(Error.FromStatus(status, message));

    public static Result<T> NotFound(string code, string message) => Fail(code, message, 404);
    public static Result<T> Conflict(string code, string message) => Fail(code, message, 409);
    public static Result<T> Invalid(string code, string message) => Fail(code, message, 400);
}

// For operations that return nothing, such as delete
public sealed class Result
{
    public Error? Error { get; init; }
    public bool IsSuccess => Error is null;

    public static Result Ok() => new();

    public static Result Fail(Error error) => new() { Error = error };
    public static Result Fail(string code, string message, int status) => Fail(new Error(code, message, status));
    public static Result Fail(int status, string message) => Fail(Error.FromStatus(status, message));

    public static Result NotFound(string code, string message) => Fail(code, message, 404);
    public static Result Conflict(string code, string message) => Fail(code, message, 409);
    public static Result Invalid(string code, string message) => Fail(code, message, 400);
}