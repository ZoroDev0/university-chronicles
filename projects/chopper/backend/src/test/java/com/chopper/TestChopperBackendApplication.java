package com.chopper;

import org.springframework.boot.SpringApplication;

public class TestChopperBackendApplication {

	public static void main(String[] args) {
		SpringApplication.from(ChopperBackendApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
