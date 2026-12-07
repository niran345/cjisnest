package us.cjisnest.api;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApiController {

    private final WorkspaceStore store;
    private final ComplianceService compliance;

    public ApiController(WorkspaceStore store, ComplianceService compliance) {
        this.store = store;
        this.compliance = compliance;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "app", "CJISNest", "mode", "spring-boot");
    }

    @GetMapping("/controls")
    public JsonNode controls() {
        return compliance.catalog();
    }

    @GetMapping("/workspace")
    public ResponseEntity<?> getWorkspace() {
        return store.load().<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(404).body(Map.of("error", "no workspace yet")));
    }

    @PutMapping("/workspace")
    public ResponseEntity<?> putWorkspace(@RequestBody JsonNode ws) {
        if (ws == null || !ws.isObject() || !ws.path("agency").isObject() || !ws.path("controls").isObject()) {
            return ResponseEntity.badRequest().body(Map.of("error", "body must be a CJISNest workspace with agency and controls"));
        }
        store.save(ws);
        return ResponseEntity.ok(Map.of("ok", true, "savedAt", Instant.now().toString(), "score", compliance.score(ws)));
    }

    @GetMapping("/summary")
    public ResponseEntity<?> summary() {
        return store.load().<ResponseEntity<?>>map(ws -> {
            int s = compliance.score(ws);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("agency", ws.path("agency").path("name").asText(""));
            m.put("score", s);
            m.put("grade", ComplianceService.grade(s));
            m.put("counts", compliance.counts(ws));
            m.put("overdue", compliance.overdue(ws, LocalDate.now()));
            m.put("auditDate", ws.path("agency").path("auditDate").asText(""));
            return ResponseEntity.ok(m);
        }).orElseGet(() -> ResponseEntity.status(404).body(Map.of("error", "no workspace yet")));
    }

    @ExceptionHandler(org.springframework.http.converter.HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> unreadable() {
        return ResponseEntity.badRequest().body(Map.of("error", "invalid JSON"));
    }
}
