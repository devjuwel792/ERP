using System.Data;
using System.Linq.Expressions;
using Dapper;
using ERP.Domain.Common;
using ERP.Domain.Interfaces;

namespace ERP.Infrastructure.Persistence.Repositories;

public class DapperGenericRepository<T> : IRepository<T> where T : BaseEntity
{
    protected readonly IDbConnection _connection;
    protected readonly IDbTransaction? _transaction;
    protected readonly string _tableName;

    public DapperGenericRepository(IDbConnection connection, IDbTransaction? transaction = null)
    {
        _connection = connection;
        _transaction = transaction;
        _tableName = GetTableName();
    }

    private string GetTableName()
    {
        var type = typeof(T);
        if (type.Name == "ApplicationUser") return "\"users\"";

        var tableAttr = type.GetCustomAttributes(typeof(System.ComponentModel.DataAnnotations.Schema.TableAttribute), true)
            .FirstOrDefault() as System.ComponentModel.DataAnnotations.Schema.TableAttribute;
        if (tableAttr != null) return $"\"{tableAttr.Name}\"";

        var name = type.Name.ToLower();
        if (name.EndsWith("y")) return $"\"{name[..^1]}ies\"";
        return $"\"{name}s\"";
    }

    public async Task<T?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var sql = $"SELECT * FROM {_tableName} WHERE \"Id\" = @Id AND (\"IsDeleted\" = FALSE OR \"IsDeleted\" IS NULL) LIMIT 1;";
        return await _connection.QueryFirstOrDefaultAsync<T>(new CommandDefinition(sql, new { Id = id }, _transaction, cancellationToken: cancellationToken));
    }

    public async Task<IReadOnlyList<T>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var sql = $"SELECT * FROM {_tableName} WHERE (\"IsDeleted\" = FALSE OR \"IsDeleted\" IS NULL);";
        var result = await _connection.QueryAsync<T>(new CommandDefinition(sql, transaction: _transaction, cancellationToken: cancellationToken));
        return result.ToList();
    }

    public async Task<IReadOnlyList<T>> FindAsync(Expression<Func<T, bool>> predicate, CancellationToken cancellationToken = default)
    {
        // For dynamic predicates in Dapper, fallback to in-memory filter or standard query
        var all = await GetAllAsync(cancellationToken);
        return all.AsQueryable().Where(predicate).ToList();
    }

    public async Task AddAsync(T entity, CancellationToken cancellationToken = default)
    {
        var properties = typeof(T).GetProperties()
            .Where(p => p.Name != "DomainEvents" && p.CanWrite)
            .ToList();

        var columns = string.Join(", ", properties.Select(p => $"\"{p.Name}\""));
        var parameters = string.Join(", ", properties.Select(p => $"@{p.Name}"));

        var sql = $"INSERT INTO {_tableName} ({columns}) VALUES ({parameters});";
        await _connection.ExecuteAsync(new CommandDefinition(sql, entity, _transaction, cancellationToken: cancellationToken));
    }

    public void Update(T entity)
    {
        var properties = typeof(T).GetProperties()
            .Where(p => p.Name != "Id" && p.Name != "DomainEvents" && p.CanWrite)
            .ToList();

        var setClause = string.Join(", ", properties.Select(p => $"\"{p.Name}\" = @{p.Name}"));
        var sql = $"UPDATE {_tableName} SET {setClause} WHERE \"Id\" = @Id;";

        _connection.Execute(sql, entity, _transaction);
    }

    public void Delete(T entity)
    {
        if (entity is AuditableEntity auditable)
        {
            auditable.IsDeleted = true;
            auditable.DeletedAt = DateTimeOffset.UtcNow;
            var sql = $"UPDATE {_tableName} SET \"IsDeleted\" = TRUE, \"DeletedAt\" = @DeletedAt WHERE \"Id\" = @Id;";
            _connection.Execute(sql, new { Id = entity.Id, auditable.DeletedAt }, _transaction);
        }
        else
        {
            var sql = $"DELETE FROM {_tableName} WHERE \"Id\" = @Id;";
            _connection.Execute(sql, new { Id = entity.Id }, _transaction);
        }
    }

    public async Task<bool> ExistsAsync(Expression<Func<T, bool>> predicate, CancellationToken cancellationToken = default)
    {
        var all = await GetAllAsync(cancellationToken);
        return all.AsQueryable().Any(predicate);
    }

    public async Task<int> CountAsync(Expression<Func<T, bool>> predicate, CancellationToken cancellationToken = default)
    {
        var all = await GetAllAsync(cancellationToken);
        return all.AsQueryable().Count(predicate);
    }
}

