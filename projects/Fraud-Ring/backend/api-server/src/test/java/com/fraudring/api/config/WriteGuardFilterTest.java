package com.fraudring.api.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

class WriteGuardFilterTest {

    private static WriteGuardFilter filter(String protect, String token) {
        AppProperties props = new AppProperties();
        props.getAdmin().setProtectWrites(protect);
        props.getAdmin().setToken(token);
        return new WriteGuardFilter(props);
    }

    private static MockHttpServletResponse run(WriteGuardFilter f, String method, String path, String header) throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest(method, path);
        if (header != null) req.addHeader(WriteGuardFilter.ADMIN_TOKEN_HEADER, header);
        MockHttpServletResponse res = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();
        f.doFilter(req, res, chain);
        if (res.getStatus() == 200) assertNotNull(chain.getRequest(), "request should pass the guard");
        else assertNull(chain.getRequest(), "request should be stopped by the guard");
        return res;
    }

    @Test
    void offWhenProtectionDisabled() throws Exception {
        assertEquals(200, run(filter("false", ""), "DELETE", "/api/v1/datasets/abc", null).getStatus());
    }

    @Test
    void blocksDestructiveWritesWithoutToken() throws Exception {
        WriteGuardFilter f = filter("true", "s3cret-token");
        assertEquals(403, run(f, "DELETE", "/api/v1/datasets/abc", null).getStatus());
        assertEquals(403, run(f, "PATCH", "/api/v1/datasets/abc", null).getStatus());
        assertEquals(403, run(f, "POST", "/api/v1/datasets/generate", null).getStatus());
        assertEquals(403, run(f, "POST", "/api/v1/datasets/imports/upload", "wrong").getStatus());
        assertEquals(403, run(f, "POST", "/api/v1/datasets/imports/x/commit", null).getStatus());
    }

    @Test
    void allowsWritesWithCorrectToken() throws Exception {
        WriteGuardFilter f = filter("true", "s3cret-token");
        assertEquals(200, run(f, "DELETE", "/api/v1/datasets/abc", "s3cret-token").getStatus());
    }

    @Test
    void readsAndOtherEndpointsStayOpen() throws Exception {
        WriteGuardFilter f = filter("true", "s3cret-token");
        assertEquals(200, run(f, "GET", "/api/v1/datasets/abc", null).getStatus());
        assertEquals(200, run(f, "GET", "/api/v1/datasets", null).getStatus());
        assertEquals(200, run(f, "OPTIONS", "/api/v1/datasets/abc", null).getStatus());
        assertEquals(200, run(f, "POST", "/api/v1/benchmarks", null).getStatus());
    }

    @Test
    void refusesEverythingProtectedWhenNoTokenConfigured() throws Exception {
        WriteGuardFilter f = filter("true", "");
        assertEquals(403, run(f, "DELETE", "/api/v1/datasets/abc", "").getStatus());
    }
}
