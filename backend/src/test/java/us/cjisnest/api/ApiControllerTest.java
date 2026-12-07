package us.cjisnest.api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "cjisnest.data-dir=${java.io.tmpdir}/cjisnest-test-${random.uuid}")
@AutoConfigureMockMvc
@DirtiesContext
class ApiControllerTest {

    static final String WS = """
        {"version":1,"agency":{"name":"Test PD","auditDate":"2000-01-01"},
         "controls":{"IA-2":{"status":"implemented"},"AC-8":{"status":"in_progress"},"AC-18":{"status":"na"},
                     "SI-2":{"status":"implemented","reviewed":"2000-01-01"}},
         "people":[{"id":"P1","name":"A","active":true,"start":"2000-01-01","trained":"","fingerprint":"","mfa":true}],
         "scans":[],"incidents":[],"vendors":[]}
        """;

    @Autowired MockMvc mvc;

    @Test
    void healthAndCatalog() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
        mvc.perform(get("/api/controls")).andExpect(status().isOk())
            .andExpect(jsonPath("$.families", hasSize(20)))
            .andExpect(jsonPath("$.controls", hasSize(greaterThanOrEqualTo(80))))
            .andExpect(jsonPath("$.policy", containsString("CJISSECPOL")));
    }

    @Test
    void workspaceRoundTripAndSummary() throws Exception {
        mvc.perform(get("/api/summary")).andExpect(status().isNotFound());
        mvc.perform(get("/api/workspace")).andExpect(status().isNotFound());
        mvc.perform(put("/api/workspace").contentType(MediaType.APPLICATION_JSON).content(WS))
            .andExpect(status().isOk()).andExpect(jsonPath("$.ok").value(true)).andExpect(jsonPath("$.score", greaterThan(0)));
        mvc.perform(get("/api/workspace")).andExpect(status().isOk())
            .andExpect(jsonPath("$.agency.name").value("Test PD"))
            .andExpect(jsonPath("$.controls.IA-2.status").value("implemented"));
        mvc.perform(get("/api/summary")).andExpect(status().isOk())
            .andExpect(jsonPath("$.agency").value("Test PD"))
            .andExpect(jsonPath("$.counts.implemented").value(2))
            .andExpect(jsonPath("$.counts.in_progress").value(1))
            .andExpect(jsonPath("$.counts.na").value(1))
            // SI-2 review, training, fingerprint and the past audit date are all overdue
            .andExpect(jsonPath("$.overdue").value(4))
            .andExpect(jsonPath("$.grade").value("High risk"));
    }

    @Test
    void rejectsInvalidBodies() throws Exception {
        for (String body : new String[] {"[]", "{}", "{\"agency\":{}}", "not json"}) {
            mvc.perform(put("/api/workspace").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
        }
    }
}
