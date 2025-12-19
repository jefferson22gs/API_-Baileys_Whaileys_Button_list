/**
 * Formatadores para diferentes tipos de dados
 */

export class Formatters {
    /**
     * Formata telefone brasileiro
     */
    static formatPhone(phone: string): string {
        const cleaned = phone.replace(/\D/g, '');

        if (cleaned.length === 11) {
            return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
        } else if (cleaned.length === 10) {
            return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 6)}-${cleaned.slice(6)}`;
        }

        return phone;
    }

    /**
     * Formata CPF
     */
    static formatCPF(cpf: string): string {
        const cleaned = cpf.replace(/\D/g, '');

        if (cleaned.length === 11) {
            return `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6, 9)}-${cleaned.slice(9)}`;
        }

        return cpf;
    }

    /**
     * Formata CNPJ
     */
    static formatCNPJ(cnpj: string): string {
        const cleaned = cnpj.replace(/\D/g, '');

        if (cleaned.length === 14) {
            return `${cleaned.slice(0, 2)}.${cleaned.slice(2, 5)}.${cleaned.slice(5, 8)}/${cleaned.slice(8, 12)}-${cleaned.slice(12)}`;
        }

        return cnpj;
    }

    /**
     * Formata moeda brasileira
     */
    static formatCurrency(value: number): string {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    }

    /**
     * Formata data para pt-BR
     */
    static formatDate(date: Date): string {
        return date.toLocaleDateString('pt-BR');
    }

    /**
     * Formata data e hora para pt-BR
     */
    static formatDateTime(date: Date): string {
        return date.toLocaleString('pt-BR');
    }

    /**
     * Formata horário
     */
    static formatTime(date: Date): string {
        return date.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Formata duração em ms para texto legível
     */
    static formatDuration(ms: number): string {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) {
            return `${days}d ${hours % 24}h`;
        } else if (hours > 0) {
            return `${hours}h ${minutes % 60}m`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
        } else {
            return `${seconds}s`;
        }
    }

    /**
     * Formata tamanho de arquivo
     */
    static formatFileSize(bytes: number): string {
        const units = ['B', 'KB', 'MB', 'GB', 'TB'];
        let size = bytes;
        let unitIndex = 0;

        while (size >= 1024 && unitIndex < units.length - 1) {
            size /= 1024;
            unitIndex++;
        }

        return `${size.toFixed(2)} ${units[unitIndex]}`;
    }

    /**
     * Formata número com separadores de milhar
     */
    static formatNumber(value: number): string {
        return new Intl.NumberFormat('pt-BR').format(value);
    }

    /**
     * Formata porcentagem
     */
    static formatPercentage(value: number, decimals: number = 1): string {
        return `${value.toFixed(decimals)}%`;
    }

    /**
     * Trunca texto com reticências
     */
    static truncate(text: string, maxLength: number): string {
        if (text.length <= maxLength) return text;
        return text.slice(0, maxLength - 3) + '...';
    }

    /**
     * Capitaliza primeira letra
     */
    static capitalize(text: string): string {
        return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
    }

    /**
     * Capitaliza cada palavra
     */
    static titleCase(text: string): string {
        return text
            .split(' ')
            .map(word => this.capitalize(word))
            .join(' ');
    }

    /**
     * Remove acentos
     */
    static removeAccents(text: string): string {
        return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    /**
     * Cria slug a partir de texto
     */
    static slugify(text: string): string {
        return this.removeAccents(text)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    /**
     * Mascara dados sensíveis
     */
    static maskSensitiveData(data: string, visibleChars: number = 4): string {
        if (data.length <= visibleChars) return data;

        const visible = data.slice(-visibleChars);
        const masked = '*'.repeat(data.length - visibleChars);

        return masked + visible;
    }

    /**
     * Formata tempo relativo (ex: "há 5 minutos")
     */
    static formatRelativeTime(date: Date): string {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffSec = Math.floor(diffMs / 1000);
        const diffMin = Math.floor(diffSec / 60);
        const diffHour = Math.floor(diffMin / 60);
        const diffDay = Math.floor(diffHour / 24);

        if (diffDay > 0) {
            return `há ${diffDay} dia${diffDay > 1 ? 's' : ''}`;
        } else if (diffHour > 0) {
            return `há ${diffHour} hora${diffHour > 1 ? 's' : ''}`;
        } else if (diffMin > 0) {
            return `há ${diffMin} minuto${diffMin > 1 ? 's' : ''}`;
        } else {
            return 'agora mesmo';
        }
    }
}
