from datetime import datetime
from typing import Annotated, Optional
from bson import ObjectId
from pydantic import BaseModel, ConfigDict, Field
from pydantic_core import core_schema


class _ObjectIdAnnotation:
    @classmethod
    def __get_pydantic_core_schema__(cls, source_type, handler):
        def validar(v):
            if isinstance(v, ObjectId):
                return str(v)
            if isinstance(v, str) and ObjectId.is_valid(v):
                return v
            raise ValueError("ObjectId inválido")

        return core_schema.json_or_python_schema(
            json_schema=core_schema.str_schema(),
            python_schema=core_schema.no_info_plain_validator_function(validar),
            serialization=core_schema.to_string_ser_schema(),
        )


PyObjectId = Annotated[str, _ObjectIdAnnotation]


class TourBase(BaseModel):
    destino: str = Field(..., min_length=3, max_length=150)
    duracion_dias: int = Field(..., ge=1, le=90)
    precio_persona: float = Field(..., gt=0)
    cupos_abiertos: bool = True
    descripcion: Optional[str] = None
    imagen_url: str = Field(
        ...,
        min_length=5,
        description="URL pública de la imagen del paquete turístico",
    )


class TourCreate(TourBase):
    pass


class TourUpdate(BaseModel):
    destino: Optional[str] = None
    duracion_dias: Optional[int] = None
    precio_persona: Optional[float] = None
    cupos_abiertos: Optional[bool] = None
    descripcion: Optional[str] = None
    imagen_url: Optional[str] = None


class Tour(TourBase):
    id: PyObjectId = Field(alias="_id")
    fecha_creacion: datetime = Field(default_factory=datetime.now)
    model_config = ConfigDict(populate_by_name=True, arbitrary_types_allowed=True)
