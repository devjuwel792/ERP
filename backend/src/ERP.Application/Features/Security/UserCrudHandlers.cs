using Dapper;
using ERP.Application.Common.Interfaces;
using ERP.Shared.Models;
using MediatR;

namespace ERP.Application.Features.Security;

public record UserDto
{
    public Guid Id { get; init; }
    public Guid CompanyId { get; init; }
    public Guid? BranchId { get; init; }
    public string Email { get; init; } = string.Empty;
    public string FirstName { get; init; } = string.Empty;
    public string LastName { get; init; } = string.Empty;
    public string? PhoneNumber { get; init; }
    public string Role { get; init; } = string.Empty;
    public bool IsActive { get; init; }
    public DateTime CreatedAt { get; init; }
}

public record GetUsersQuery(Guid TenantId) : IRequest<Result<IEnumerable<UserDto>>>;

public record GetUserByIdQuery(Guid Id, Guid TenantId) : IRequest<Result<UserDto>>;

public record CreateUserCommand(
    Guid TenantId,
    Guid CompanyId,
    Guid? BranchId,
    string Email,
    string Password,
    string FirstName,
    string LastName,
    string? PhoneNumber,
    string Role
) : IRequest<Result<Guid>>;

public record UpdateUserCommand(
    Guid Id,
    Guid TenantId,
    string FirstName,
    string LastName,
    string? PhoneNumber,
    string Role,
    bool IsActive
) : IRequest<Result<bool>>;

public record DeleteUserCommand(
    Guid Id,
    Guid TenantId
) : IRequest<Result<bool>>;

public class UserCrudHandlers :
    IRequestHandler<GetUsersQuery, Result<IEnumerable<UserDto>>>,
    IRequestHandler<GetUserByIdQuery, Result<UserDto>>,
    IRequestHandler<CreateUserCommand, Result<Guid>>,
    IRequestHandler<UpdateUserCommand, Result<bool>>,
    IRequestHandler<DeleteUserCommand, Result<bool>>
{
    private readonly IDbConnectionFactory _db;
    private readonly IPasswordHasher _passwordHasher;

    public UserCrudHandlers(IDbConnectionFactory db, IPasswordHasher passwordHasher)
    {
        _db = db;
        _passwordHasher = passwordHasher;
    }

    public async Task<Result<IEnumerable<UserDto>>> Handle(GetUsersQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""BranchId"", ""Email"", ""FirstName"", 
                   ""LastName"", ""PhoneNumber"", ""Role"", ""IsActive"", ""CreatedAt""
            FROM ""users""
            WHERE ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE
            ORDER BY ""CreatedAt"" DESC";

        var users = await conn.QueryAsync<UserDto>(sql, new { request.TenantId });
        return Result<IEnumerable<UserDto>>.Success(users);
    }

    public async Task<Result<UserDto>> Handle(GetUserByIdQuery request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            SELECT ""Id"", ""CompanyId"", ""BranchId"", ""Email"", ""FirstName"", 
                   ""LastName"", ""PhoneNumber"", ""Role"", ""IsActive"", ""CreatedAt""
            FROM ""users""
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var user = await conn.QueryFirstOrDefaultAsync<UserDto>(sql, new { request.Id, request.TenantId });
        if (user == null)
            return Result<UserDto>.Failure("User not found");

        return Result<UserDto>.Success(user);
    }

    public async Task<Result<Guid>> Handle(CreateUserCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        var id = Guid.NewGuid();
        var passwordHash = _passwordHasher.HashPassword(request.Password);

        const string sql = @"
            INSERT INTO ""users"" (
                ""Id"", ""TenantId"", ""CompanyId"", ""BranchId"", ""Email"", 
                ""PasswordHash"", ""FirstName"", ""LastName"", ""PhoneNumber"", 
                ""Role"", ""IsActive"", ""CreatedAt"", ""CreatedBy"", ""IsDeleted""
            ) VALUES (
                @Id, @TenantId, @CompanyId, @BranchId, @Email, 
                @PasswordHash, @FirstName, @LastName, @PhoneNumber, 
                @Role, TRUE, CURRENT_TIMESTAMP, @TenantId, FALSE
            )";

        await conn.ExecuteAsync(sql, new
        {
            Id = id,
            request.TenantId,
            request.CompanyId,
            request.BranchId,
            request.Email,
            PasswordHash = passwordHash,
            request.FirstName,
            request.LastName,
            request.PhoneNumber,
            request.Role
        });

        return Result<Guid>.Success(id);
    }

    public async Task<Result<bool>> Handle(UpdateUserCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""users""
            SET ""FirstName"" = @FirstName,
                ""LastName"" = @LastName,
                ""PhoneNumber"" = @PhoneNumber,
                ""Role"" = @Role,
                ""IsActive"" = @IsActive,
                ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId AND ""IsDeleted"" = FALSE";

        var rows = await conn.ExecuteAsync(sql, new
        {
            request.Id,
            request.TenantId,
            request.FirstName,
            request.LastName,
            request.PhoneNumber,
            request.Role,
            request.IsActive
        });

        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("User not found");
    }

    public async Task<Result<bool>> Handle(DeleteUserCommand request, CancellationToken cancellationToken)
    {
        using var conn = _db.CreateConnection();
        const string sql = @"
            UPDATE ""users""
            SET ""IsDeleted"" = TRUE, ""UpdatedAt"" = CURRENT_TIMESTAMP
            WHERE ""Id"" = @Id AND ""TenantId"" = @TenantId";

        var rows = await conn.ExecuteAsync(sql, new { request.Id, request.TenantId });
        return rows > 0 ? Result<bool>.Success(true) : Result<bool>.Failure("User not found");
    }
}
