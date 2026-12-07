package us.cjisnest.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"cjisnest.api-key=s3cret", "cjisnest.data-dir=${java.io.tmpdir}/cjisnest-key-${random.uuid}"})
@AutoConfigureMockMvc
@DirtiesContext
class ApiKeyTest {

    @Autowired MockMvc mvc;

    @Test
    void keyRequiredExceptHealth() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk());
        mvc.perform(get("/api/controls")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/controls").header("X-API-Key", "wrong")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/controls").header("X-API-Key", "s3cret")).andExpect(status().isOk());
    }

    @Test
    void scoringMatchesWebRules() {
        // all-implemented = 100, grade boundaries
        org.junit.jupiter.api.Assertions.assertEquals("Audit ready", ComplianceService.grade(90));
        org.junit.jupiter.api.Assertions.assertEquals("Nearly ready", ComplianceService.grade(70));
        org.junit.jupiter.api.Assertions.assertEquals("Gaps to close", ComplianceService.grade(40));
        org.junit.jupiter.api.Assertions.assertEquals("High risk", ComplianceService.grade(39));
    }
}
