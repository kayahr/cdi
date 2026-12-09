/*
 * Copyright (C) 2026 Klaus Reimer
 * SPDX-License-Identifier: MIT
 */

import { InjectionToken } from "../main/InjectionToken.ts";
import { type Injector, injectable } from "../main/index.ts";

// TypeScript checks this file during the build. The test runner only loads *.test.js files.
declare const injector: Injector;

const divide = (dividend: number, divisor: number) => dividend / divisor;
const numberToken = new InjectionToken<number>("number");
const stringToken = new InjectionToken<string>("string");
const divideToken = new InjectionToken<(dividend: number) => number>("divide");
const wrongDivideToken = new InjectionToken<typeof divide>("wrong-divide");

class Test {}
class FactoryTest {}

// @ts-expect-error Value registrations must specify a token
injector.setValue("missing-token");
// @ts-expect-error Value registrations must not use an empty token array
injector.setValue(1, []);
// @ts-expect-error Must not compile because token type does not match value type
injector.setValue("wrong", numberToken);
// @ts-expect-error Must not compile because token type does not match class type
injector.setClass(Test, { token: stringToken });
// @ts-expect-error Must not compile because token type does not match factory result type
injector.setFactory(FactoryTest, () => new FactoryTest(), { token: stringToken });
// @ts-expect-error Must not compile because token type does not match token-qualified factory result type
injector.setFactory(numberToken, () => "wrong");
// @ts-expect-error Must not compile because inject token type does not match the token-qualified factory parameter type
injector.setFactory(numberToken, (value: number) => value, { inject: [ stringToken ] });
// @ts-expect-error Must not compile because token type does not match resolved function signature
injector.setFunction(divide, [ null, numberToken ], { token: wrongDivideToken });

injector.setValue(2, numberToken);
injector.setFunction(divide, [ null, numberToken ], { token: divideToken });

const resolvedDivide = injector.getSync(divide);
resolvedDivide();
resolvedDivide(10);
resolvedDivide(10, 2);
// @ts-expect-error Must not compile because resolved raw function qualifiers must still preserve parameter types
resolvedDivide("wrong");

class DepA { public a = 1; }
class DepB { public b = 2; }

class WithDependencies {
    public readonly dependencies: [DepA, DepB];

    public constructor(a: DepA, b: DepB) {
        this.dependencies = [ a, b ];
    }
}

// @ts-expect-error Must not compile because inject array is empty
@injectable({ inject: [] })
export class EmptyInject extends WithDependencies {}

// @ts-expect-error Must not compile because inject option is missing
@injectable({})
export class MissingInject extends WithDependencies {}

// @ts-expect-error Must not compile because null inject is not allowed for singletons
@injectable({ inject: [ DepA, null ] })
export class NullInject extends WithDependencies {}

// @ts-expect-error Must not compile because token type does not match decorated class type
@injectable({ inject: [ DepA, DepB ], token: stringToken })
export class WrongToken extends WithDependencies {}
