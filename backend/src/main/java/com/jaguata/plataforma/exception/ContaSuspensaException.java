package com.jaguata.plataforma.exception;

/** Credenciais corretas, mas a conta foi suspensa pela administração. */
public class ContaSuspensaException extends RuntimeException {
    public ContaSuspensaException() {
        super("Esta conta está suspensa. Entre em contato com a administração da plataforma.");
    }
}
