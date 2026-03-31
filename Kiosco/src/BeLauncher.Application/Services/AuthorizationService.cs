using System.Collections.Generic;
using BeLauncher.Domain;

namespace BeLauncher.Application.Services;

public sealed class AuthorizationService : IAuthorizationService
{
    private readonly IAppsRepository _appsRepo;
    public AuthorizationService(IAppsRepository appsRepo) => _appsRepo = appsRepo;

    public bool IsAppAllowedForUser(long userId, long appId) => _appsRepo.IsAppAllowed(userId, appId);

    public IReadOnlyList<AppEntity> GetAllowedAppsForUser(long userId) => _appsRepo.GetAppsAllowedByUser(userId);
}

