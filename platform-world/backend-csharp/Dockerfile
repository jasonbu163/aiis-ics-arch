# 仅以 backend-csharp 为上下文，发布阶段不接受现场配置。
ARG PW_SOURCE=cn
FROM mcr.m.daocloud.io/dotnet/sdk:10.0.403 AS sdk-cn
FROM mcr.microsoft.com/dotnet/sdk:10.0.403 AS sdk-official
FROM sdk-${PW_SOURCE} AS build
ARG PW_SOURCE
WORKDIR /src
COPY global.json Directory.Packages.props packages.lock.json NuGet.Config AIIS.Backend.Api.csproj ./
RUN if [ "$PW_SOURCE" = official ]; then \
      dotnet restore AIIS.Backend.Api.csproj --locked-mode --source https://api.nuget.org/v3/index.json; \
    else test "$PW_SOURCE" = cn && dotnet restore AIIS.Backend.Api.csproj --locked-mode; fi
COPY . .
RUN dotnet publish AIIS.Backend.Api.csproj -c Release --no-restore -o /out

FROM mcr.m.daocloud.io/dotnet/aspnet:10.0.14 AS runtime-cn
FROM mcr.microsoft.com/dotnet/aspnet:10.0.14 AS runtime-official
FROM runtime-${PW_SOURCE}
WORKDIR /app
COPY --from=build /out/ ./
RUN chmod -R a+rX,go-w /app/app /app/Common /app/read-columns.txt && test -f /usr/share/zoneinfo/Asia/Shanghai && mkdir -m 0555 /etc/aiis-empty-certs && touch /etc/aiis-csharp-container && chmod 0444 /etc/aiis-csharp-container
ENV TZ=Asia/Shanghai ASPNETCORE_HTTP_PORTS="" \
    SSL_CERT_FILE=/run/pw/ca.pem SSL_CERT_DIR=/etc/aiis-empty-certs
USER app
EXPOSE 18108
HEALTHCHECK --interval=15s --timeout=12s --start-period=20s --retries=3 CMD ["dotnet","AIIS.Backend.Api.dll","--aiis-ready"]
ENTRYPOINT ["dotnet","AIIS.Backend.Api.dll","--aiis-container"]
