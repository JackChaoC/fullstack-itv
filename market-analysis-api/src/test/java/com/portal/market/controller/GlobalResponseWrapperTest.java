package com.portal.market.controller;

import com.portal.market.advice.GlobalResponseWrapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GlobalResponseWrapperTest {

    private MockMvc mockMvc;

    @RestController
    static class DummyController {
        @GetMapping("/dummy/get")
        Map<String, String> getData() {
            return Map.of("key", "value");
        }

        @PostMapping("/dummy/post")
        Map<String, String> createData() {
            return Map.of("created", "true");
        }

        @PutMapping("/dummy/put")
        Map<String, String> updateData() {
            return Map.of("updated", "true");
        }

        @DeleteMapping("/dummy/delete")
        Map<String, String> deleteData() {
            return Map.of("deleted", "true");
        }

        @PostMapping("/dummy/explicit-status")
        @ResponseStatus(HttpStatus.ACCEPTED)
        Map<String, String> explicitStatus() {
            return Map.of("status", "accepted");
        }

        @PostMapping("/dummy/explicit-entity")
        ResponseEntity<Map<String, String>> explicitEntity() {
            return ResponseEntity.ok(Map.of("entity", "ok"));
        }
    }

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new DummyController())
                .setControllerAdvice(new GlobalResponseWrapper())
                .build();
    }

    @Test
    void setsStatusByHttpMethodAndReturnsRawBody() throws Exception {
        mockMvc.perform(get("/dummy/get"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.key", is("value")));

        mockMvc.perform(post("/dummy/post"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.created", is("true")));

        mockMvc.perform(put("/dummy/put"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updated", is("true")));

        mockMvc.perform(delete("/dummy/delete"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleted", is("true")));
    }

    @Test
    void respectsExplicitResponseStatusAndResponseEntity() throws Exception {
        mockMvc.perform(post("/dummy/explicit-status"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.status", is("accepted")));

        mockMvc.perform(post("/dummy/explicit-entity"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entity", is("ok")));
    }
}
