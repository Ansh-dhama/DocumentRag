package com.example.backend.DocumentRag.ServiceImpl;

import com.example.backend.DocumentRag.Service.CookieService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;


@Service
public class CookieServiceImpl implements CookieService {
    private final String refreshTokenCookie;
    private final boolean cookieSecure;
    private final boolean cookieHttp;
    private final String cookieDomain;
    private final String cookieSameSite;

    public CookieServiceImpl(
            @Value("${jwt.refresh-token-cookie-name}")
            String refreshTokenCookie,

            @Value("${jwt.cookie-secure:false}")
            boolean cookieSecure,

            @Value("${jwt.cookie-http-only:true}")
            boolean cookieHttp,

            @Value("${jwt.cookie-domain:}")
            String cookieDomain,

            @Value("${jwt.cookie-same-site:Lax}")
            String cookieSameSite
    ) {
        this.refreshTokenCookie = refreshTokenCookie;
        this.cookieSecure = cookieSecure;
        this.cookieHttp = cookieHttp;
        this.cookieDomain = cookieDomain;
        this.cookieSameSite = cookieSameSite;
    }

    @Override
    public void attackAccessToken(HttpServletResponse response, String accessToken , long age) {


        ResponseCookie.ResponseCookieBuilder builder =
                ResponseCookie.from(refreshTokenCookie, accessToken)
                        .httpOnly(cookieHttp)
                        .secure(cookieSecure)
                        .path("/")
                        .maxAge(age/1000)
                        .sameSite(cookieSameSite);

        if (cookieDomain != null && !cookieDomain.isBlank()) {
            builder.domain(cookieDomain);
        }

        response.addHeader(
                HttpHeaders.SET_COOKIE,
                builder.build().toString()
        );

    }

    @Override
    public void detachAccessToken(HttpServletResponse response) {
        ResponseCookie.ResponseCookieBuilder builder =
                ResponseCookie.from(refreshTokenCookie, "")
                        .httpOnly(cookieHttp)
                        .secure(cookieSecure)
                        .path("/")
                        .sameSite(cookieSameSite);
        response.addHeader(HttpHeaders.SET_COOKIE , builder.build().toString());
    }

}
