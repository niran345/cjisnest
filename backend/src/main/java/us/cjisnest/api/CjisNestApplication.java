package us.cjisnest.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** CJISNest shared-workspace API. Stores one agency workspace as JSON on disk. */
@SpringBootApplication
public class CjisNestApplication {
    public static void main(String[] args) {
        SpringApplication.run(CjisNestApplication.class, args);
    }
}
