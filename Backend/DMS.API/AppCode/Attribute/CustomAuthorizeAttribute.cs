using Common;
using DMS.API.AppCode.Enum;
using DMS.BUSINESS.Services.AD;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace DMS.API.AppCode.Attribute
{
    public class CustomAuthorizeAttribute : AuthorizeAttribute, IAsyncAuthorizationFilter
    {
        public string Right { get; set; }

        public CustomAuthorizeAttribute()
        {
        }
        public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
        {
            if (context != null)
            {
                var token = context.HttpContext?.Request?.Headers.Authorization.ToString()?.Split(" ")?.ToList();

                if (token != null && token.Count > 1)
                {
                    JwtSecurityTokenHandler tokenHandler = new();
                    JwtSecurityToken securityToken = (JwtSecurityToken)tokenHandler.ReadToken(token[1]);

                    var claims = securityToken.Claims.ToList();
                    var username = claims.FirstOrDefault(x => x.Type == ClaimTypes.Name)?.Value;
                    var rightService = context.HttpContext.RequestServices.GetService(typeof(IRightService)) as IRightService;
                    if (rightService == null)
                    {
                        context.Result = new UnauthorizedResult();
                        return;
                    }

                    var requiredRights = (Right ?? string.Empty)
                        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

                    bool isRight = false;
                    foreach (var requiredRight in requiredRights)
                    {
                        if (await rightService.CheckRight(requiredRight, username ?? string.Empty))
                        {
                            isRight = true;
                            break;
                        }
                    }

                    if (!isRight)
                    {
                        var result = new TransferObject
                        {
                            Status = false
                        };
                        result.MessageObject.Code = "403";
                        result.MessageObject.MessageType = MessageType.Error;
                        result.MessageObject.Message = $"Bạn chưa được phân quyền [{Right}]";
                        context.Result = new ObjectResult(result)
                        {
                            StatusCode = StatusCodes.Status403Forbidden
                        };
                        return;
                    }
                }
                else
                {
                    context.Result = new UnauthorizedResult();
                    return;
                }
            }
        }
    }
}
