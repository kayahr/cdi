/*
 * Copyright (C) 2026 Klaus Reimer
 * SPDX-License-Identifier: MIT
 */

import { describe, it } from "node:test";

import { assertAssignable, assertEquals, assertInstanceOf, assertSame } from "@kayahr/assert";
import { hasErrors, throwErrors } from "../main/error.ts";

describe("error", () => {
    describe("hasErrors", () => {
        it("detects whether collected failures exist", () => {
            assertSame(hasErrors([]), false);
            assertSame(hasErrors([ "boom" ]), true);
        });

        it("narrows collected failures to a non-empty tuple", () => {
            type NonEmptyErrors = readonly [unknown, ...unknown[]];
            const errors: unknown[] = [ "boom" ];

            // @ts-expect-error Must not compile because a plain array is not known to be non-empty yet.
            assertAssignable<NonEmptyErrors, typeof errors>();

            if (hasErrors(errors)) {
                assertSame((errors satisfies NonEmptyErrors)[0], "boom");
            }
        });
    });

    describe("throwErrors", () => {
        it("throws a single flattened error directly", () => {
            let thrown: unknown = null;

            try {
                throwErrors([ new AggregateError([ "boom" ], "inner") ], "outer");
            } catch (error) {
                thrown = error;
            }

            assertInstanceOf(thrown, Error);
            assertSame(thrown.message, "boom");
        });

        it("flattens nested aggregate errors recursively", () => {
            let thrown: unknown = null;

            try {
                const deepError = new AggregateError([ new Error("third") ], "deep");
                throwErrors([
                    new AggregateError([
                        new Error("first"),
                        new AggregateError([
                            "second",
                            deepError
                        ], "inner")
                    ], "outer")
                ], "flattened");
            } catch (error) {
                thrown = error;
            }

            assertInstanceOf(thrown, AggregateError);
            assertSame(thrown.message, "flattened");
            assertEquals(thrown.errors.map(error => error instanceof Error ? error.message : String(error)), [ "first", "second", "third" ]);
        });
    });
});
