package com.nexus.modules.task.dto;

import jakarta.validation.constraints.NotBlank;

public class TaskResolveRequestDTO {

    @NotBlank(message = "Hành động quyết định không được để trống")
    private String action;

    @NotBlank(message = "Ghi chú/lý do quyết định không được để trống")
    private String note;

    public TaskResolveRequestDTO() {}

    public TaskResolveRequestDTO(String action, String note) {
        this.action = action;
        this.note = note;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
