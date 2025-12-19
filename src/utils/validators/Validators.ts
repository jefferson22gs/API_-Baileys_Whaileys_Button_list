/**
 * Validadores para diferentes tipos de dados
 */

export class Validators {
    /**
     * Valida email
     */
    static isValidEmail(email: string): boolean {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email.trim());
    }

    /**
     * Valida telefone brasileiro
     */
    static isValidPhone(phone: string): boolean {
        // Remove caracteres não numéricos
        const cleaned = phone.replace(/\D/g, '');

        // Valida formato brasileiro (10 ou 11 dígitos)
        return cleaned.length === 10 || cleaned.length === 11;
    }

    /**
     * Valida URL
     */
    static isValidUrl(url: string): boolean {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Valida data no formato DD/MM/YYYY
     */
    static isValidDate(dateString: string): boolean {
        const regex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
        const match = dateString.match(regex);

        if (!match) return false;

        const day = parseInt(match[1]);
        const month = parseInt(match[2]);
        const year = parseInt(match[3]);

        if (month < 1 || month > 12) return false;
        if (day < 1 || day > 31) return false;

        const date = new Date(year, month - 1, day);
        return date.getDate() === day &&
            date.getMonth() === month - 1 &&
            date.getFullYear() === year;
    }

    /**
     * Valida horário no formato HH:MM
     */
    static isValidTime(timeString: string): boolean {
        const regex = /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/;
        return regex.test(timeString);
    }

    /**
     * Valida CPF
     */
    static isValidCPF(cpf: string): boolean {
        const cleaned = cpf.replace(/\D/g, '');

        if (cleaned.length !== 11) return false;
        if (/^(\d)\1+$/.test(cleaned)) return false;

        let sum = 0;
        for (let i = 0; i < 9; i++) {
            sum += parseInt(cleaned.charAt(i)) * (10 - i);
        }
        let digit = 11 - (sum % 11);
        if (digit >= 10) digit = 0;
        if (digit !== parseInt(cleaned.charAt(9))) return false;

        sum = 0;
        for (let i = 0; i < 10; i++) {
            sum += parseInt(cleaned.charAt(i)) * (11 - i);
        }
        digit = 11 - (sum % 11);
        if (digit >= 10) digit = 0;
        if (digit !== parseInt(cleaned.charAt(10))) return false;

        return true;
    }

    /**
     * Valida CNPJ
     */
    static isValidCNPJ(cnpj: string): boolean {
        const cleaned = cnpj.replace(/\D/g, '');

        if (cleaned.length !== 14) return false;
        if (/^(\d)\1+$/.test(cleaned)) return false;

        let size = cleaned.length - 2;
        let numbers = cleaned.substring(0, size);
        const digits = cleaned.substring(size);
        let sum = 0;
        let pos = size - 7;

        for (let i = size; i >= 1; i--) {
            sum += parseInt(numbers.charAt(size - i)) * pos--;
            if (pos < 2) pos = 9;
        }

        let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
        if (result !== parseInt(digits.charAt(0))) return false;

        size = size + 1;
        numbers = cleaned.substring(0, size);
        sum = 0;
        pos = size - 7;

        for (let i = size; i >= 1; i--) {
            sum += parseInt(numbers.charAt(size - i)) * pos--;
            if (pos < 2) pos = 9;
        }

        result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
        if (result !== parseInt(digits.charAt(1))) return false;

        return true;
    }

    /**
     * Valida se string não está vazia
     */
    static isNotEmpty(value: string): boolean {
        return value.trim().length > 0;
    }

    /**
     * Valida tamanho mínimo
     */
    static hasMinLength(value: string, minLength: number): boolean {
        return value.length >= minLength;
    }

    /**
     * Valida tamanho máximo
     */
    static hasMaxLength(value: string, maxLength: number): boolean {
        return value.length <= maxLength;
    }

    /**
     * Valida se é número
     */
    static isNumber(value: string): boolean {
        return !isNaN(Number(value));
    }

    /**
     * Valida se é número inteiro
     */
    static isInteger(value: string): boolean {
        return Number.isInteger(Number(value));
    }

    /**
     * Valida range numérico
     */
    static isInRange(value: number, min: number, max: number): boolean {
        return value >= min && value <= max;
    }
}
